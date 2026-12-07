import { isBoardId, MAX_BOARD_TEXT_LENGTH, TEXT_LOCK_RENEWAL_MS, type BoardChange, type BoardSnapshot } from "../../types/sharedBoard";
import type { DrawTypes } from "../../types/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Room = {
    snapshot: BoardSnapshot;
    frame: Uint8Array;
    listeners: Set<(frame: Uint8Array) => void>;
    textLocks: Map<string, { token: string; timeout: ReturnType<typeof setTimeout> }>;
    lastActive: number;
};

const server = globalThis as typeof globalThis & { whiteboardRooms?: Map<string, Room> };
const rooms = server.whiteboardRooms ??= new Map<string, Room>();
const encoder = new TextEncoder();
const maxBytes = 1024 * 1024;
const idleTimeout = 24 * 60 * 60 * 1000;

function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finite(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1e9;
}

function validText(value: unknown): value is string {
    return typeof value === "string" && value.length <= MAX_BOARD_TEXT_LENGTH;
}

function validElement(value: unknown): value is DrawTypes {
    if (!record(value) || !isBoardId(value.id)) {
        return false;
    }
    for (const key of ["x", "y", "width", "height", "strokeWidth", "opacity"]) {
        if (!finite(value[key])) {
            return false;
        }
    }
    if (typeof value.strokeColor !== "string" || value.strokeColor.length > 64 ||
        typeof value.backgroundColor !== "string" || value.backgroundColor.length > 64 ||
        typeof value.locked !== "boolean" ||
        (value.created !== null && (typeof value.created !== "number" || !Number.isFinite(value.created)))) {
        return false;
    }
    if (value.type === "Text") {
        return validText(value.text) && Number(value.width) > 0 && Number(value.height) > 0;
    }
    if (value.type !== "Freehand") {
        return value.type === "Circle" || value.type === "Rectangle";
    }
    return Array.isArray(value.points) && value.points.length > 0 &&
        value.points.every((point) => record(point) && finite(point.x) && finite(point.y));
}

function validChange(value: unknown): value is BoardChange {
    if (!record(value)) {
        return false;
    }
    if (value.action === "remove") {
        return isBoardId(value.id);
    }
    if (value.action === "createText") {
        return isBoardId(value.token) && validElement(value.element) && value.element.type === "Text";
    }
    if (value.action === "editText" || value.action === "renewText" || value.action === "finishText") {
        return isBoardId(value.id) && isBoardId(value.token) &&
            (value.action !== "finishText" || validText(value.text));
    }
    return (value.action === "add" || value.action === "update") &&
        validElement(value.element) && value.element.type !== "Text";
}

function frameFor(snapshot: BoardSnapshot) {
    return encoder.encode("data: " + JSON.stringify(snapshot) + "\n\n");
}

function publish(room: Room, snapshot: BoardSnapshot, frame: Uint8Array) {
    room.snapshot = snapshot;
    room.frame = frame;
    room.lastActive = Date.now();
    for (const listener of room.listeners) {
        listener(frame);
    }
}

function holdTextLock(room: Room, id: string, token: string) {
    clearTimeout(room.textLocks.get(id)?.timeout);
    const timeout = setTimeout(function expireTextLock() {
        room.textLocks.delete(id);
        const elements = room.snapshot.elements.map((element) =>
            element.id === id ? { ...element, locked: false } : element,
        );
        const snapshot = { revision: room.snapshot.revision + 1, elements };
        publish(room, snapshot, frameFor(snapshot));
    }, 3 * TEXT_LOCK_RENEWAL_MS);
    timeout.unref();
    room.textLocks.set(id, { token, timeout });
}

function findRoom(request: Request) {
    const id = new URL(request.url).searchParams.get("board");
    return isBoardId(id) ? rooms.get(id) : undefined;
}

async function readBody(request: Request): Promise<unknown> {
    const reader = request.body?.getReader();
    if (!reader) {
        throw new SyntaxError("Missing body");
    }
    const decoder = new TextDecoder();
    let size = 0;
    let json = "";
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) {
                return JSON.parse(json + decoder.decode());
            }
            size += value.byteLength;
            if (size > maxBytes) {
                await reader.cancel();
                throw new RangeError("Request too large");
            }
            json += decoder.decode(value, { stream: true });
        }
    } finally {
        reader.releaseLock();
    }
}

export async function POST(request: Request) {
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
        return new Response(null, { status: 415 });
    }
    let body: unknown;
    try {
        body = await readBody(request);
    } catch (error) {
        return new Response(null, { status: error instanceof RangeError ? 413 : 400 });
    }

    if (record(body) && body.action === "create") {
        if (!Array.isArray(body.elements)) {
            return new Response(null, { status: 400 });
        }
        const elements: unknown[] = body.elements;
        if (!elements.every(validElement) ||
            elements.some((element) => element.type === "Text" && element.locked) ||
            new Set(elements.map((element) => element.id)).size !== elements.length) {
            return new Response(null, { status: 400 });
        }
        const now = Date.now();
        for (const [id, room] of rooms) {
            if (!room.listeners.size && now - room.lastActive >= idleTimeout) {
                rooms.delete(id);
            }
        }
        if (rooms.size >= 100) {
            return new Response(null, { status: 503 });
        }
        const snapshot = { revision: 0, elements };
        const frame = frameFor(snapshot);
        if (frame.byteLength > maxBytes) {
            return new Response(null, { status: 413 });
        }
        const id = crypto.randomUUID();
        rooms.set(id, { snapshot, frame, listeners: new Set(), textLocks: new Map(), lastActive: now });
        return Response.json({ id }, { status: 201 });
    }

    const room = findRoom(request);
    if (!room) {
        return new Response(null, { status: 404 });
    }
    if (!validChange(body)) {
        return new Response(null, { status: 400 });
    }

    const id = "id" in body ? body.id : body.element.id;
    const elements = room.snapshot.elements.slice();
    const index = elements.findIndex((element) => element.id === id);
    const existing = elements[index];
    const lock = room.textLocks.get(id);
    if (body.action === "renewText" && lock?.token === body.token) {
        holdTextLock(room, id, body.token);
        return new Response(null, { status: 204 });
    }
    if (body.action === "createText" && !existing) {
        elements.push({ ...body.element, locked: true });
    } else if (body.action === "editText" && existing?.type === "Text" && !lock) {
        elements[index] = { ...existing, locked: true };
    } else if (body.action === "finishText" && existing?.type === "Text" && lock?.token === body.token) {
        elements[index] = { ...existing, locked: false, text: body.text };
    } else if (body.action === "add" && !existing) {
        elements.push(body.element);
    } else if (body.action === "update" && existing && existing.type !== "Text") {
        elements[index] = body.element;
    } else if (body.action === "remove" && existing && !lock) {
        elements.splice(index, 1);
    } else {
        return new Response(null, { status: 409 });
    }

    const snapshot = { revision: room.snapshot.revision + 1, elements };
    const frame = frameFor(snapshot);
    // Reserve one byte for each eventual change from locked:true to locked:false.
    const lockedCount = elements.filter((element) => element.type === "Text" && element.locked).length;
    if (frame.byteLength + lockedCount > maxBytes) {
        return new Response(null, { status: 413 });
    }
    if (body.action === "createText" || body.action === "editText") {
        holdTextLock(room, id, body.token);
    } else if (body.action === "finishText") {
        clearTimeout(lock?.timeout);
        room.textLocks.delete(id);
    }
    publish(room, snapshot, frame);
    return Response.json(snapshot);
}

export function HEAD(request: Request) {
    return new Response(null, {
        status: findRoom(request) ? 204 : 404,
        headers: { "Cache-Control": "no-store" },
    });
}

export function GET(request: Request) {
    const found = findRoom(request);
    if (!found) {
        return new Response(null, { status: 404 });
    }
    const room: Room = found;
    if (room.listeners.size >= 16) {
        return new Response(null, { status: 503 });
    }

    let unsubscribe = function () {};
    let flush = function () {};
    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            let pending: Uint8Array | undefined;
            function cleanup() {
                clearInterval(heartbeat);
                room.listeners.delete(send);
                room.lastActive = Date.now();
                request.signal.removeEventListener("abort", close);
            }
            function close() {
                cleanup();
                controller.close();
            }
            function send(frame: Uint8Array) {
                pending = frame;
                flush();
            }
            flush = function flushSnapshot() {
                if (pending && (controller.desiredSize ?? 0) > 0) {
                    controller.enqueue(pending);
                    pending = undefined;
                }
            };
            const heartbeat = setInterval(function keepAlive() {
                if ((controller.desiredSize ?? 0) > 0) {
                    controller.enqueue(encoder.encode(": keep-alive\n\n"));
                }
            }, 15_000);
            unsubscribe = cleanup;
            room.listeners.add(send);
            request.signal.addEventListener("abort", close, { once: true });
            if (request.signal.aborted) {
                close();
            } else {
                send(room.frame);
            }
        },
        pull() { flush(); },
        cancel() { unsubscribe(); },
    });
    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-store, no-transform",
            "X-Accel-Buffering": "no",
        },
    });
}
