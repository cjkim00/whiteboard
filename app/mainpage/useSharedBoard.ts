import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isBoardId, TEXT_LOCK_RENEWAL_MS, type BoardChange, type BoardSnapshot } from "../types/sharedBoard";
import type { DrawTypes } from "../types/types";

async function post(url: string, body: unknown, signal?: AbortSignal) {
    return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
    });
}

function subscribeToLocation() {
    // Joining navigates to a new page. Sharing updates createdLink on this mount.
    return function unsubscribe() {};
}

function currentLocation() {
    return window.location.href;
}

function serverLocation() {
    return null;
}

export function useSharedBoard() {
    const initialLink = useSyncExternalStore(subscribeToLocation, currentLocation, serverLocation);
    const [createdLink, setCreatedLink] = useState<string | null>(null);
    const link = createdLink ?? initialLink;
    const id = link ? new URL(link).searchParams.get("board") : null;
    const endpoint = isBoardId(id) ? "/api/boards?board=" + id : null;
    const [snapshot, setSnapshot] = useState<BoardSnapshot>({ revision: -1, elements: [] });
    const [connected, setConnected] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const activeRequest = useRef<AbortController | null>(null);

    useEffect(function connect() {
        const stream = endpoint ? new EventSource(endpoint) : null;

        if (stream) {
            stream.onmessage = function receiveSnapshot(event) {
                const next: BoardSnapshot = JSON.parse(event.data);
                acceptSnapshot(next);
                setConnected(true);
            };
            stream.onerror = function handleConnectionError() {
                setConnected(false);
                if (stream.readyState === EventSource.CLOSED) {
                    setError("This shared board is unavailable.");
                }
            };
        }
        return function disconnect() {
            stream?.close();
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [endpoint]);

    function acceptSnapshot(next: BoardSnapshot) {
        setSnapshot(function keepLatest(previous) {
            return next.revision > previous.revision ? next : previous;
        });
    }

    async function share(elements: DrawTypes[]) {
        if (activeRequest.current) {
            return;
        }
        const request = new AbortController();
        activeRequest.current = request;
        setBusy(true);
        setError("");
        try {
            const response = await post("/api/boards", { action: "create", elements }, request.signal);
            if (!response.ok) {
                throw new Error();
            }
            const { id } = await response.json();
            if (!isBoardId(id)) {
                throw new Error();
            }
            const location = new URL(window.location.href);
            location.searchParams.set("board", id);
            acceptSnapshot({ revision: 0, elements });
            window.history.replaceState(null, "", location.href);
            setCreatedLink(location.href);
            return true;
        } catch {
            if (!request.signal.aborted) {
                setError("Could not create a shared board.");
            }
            return false;
        } finally {
            activeRequest.current = null;
            setBusy(false);
        }
    }

    async function commit(change: BoardChange) {
        if (!endpoint || (!connected && change.action !== "finishText") || activeRequest.current) {
            return false;
        }
        const request = new AbortController();
        activeRequest.current = request;
        setBusy(true);
        setError("");
        try {
            const response = await post(endpoint, change, request.signal);
            if (!response.ok) {
                throw new Error();
            }
            const next: BoardSnapshot = await response.json();
            acceptSnapshot(next);
            return next;
        } catch {
            if (!request.signal.aborted) {
                setError("Could not save the change. Check the board and try again.");
            }
            return false;
        } finally {
            activeRequest.current = null;
            setBusy(false);
        }
    }

    const renewTextLock = useCallback(async function renewTextLock(id: string, token: string, signal: AbortSignal) {
        if (!endpoint) {
            return false;
        }
        try {
            const timeout = AbortSignal.timeout(TEXT_LOCK_RENEWAL_MS);
            return (await post(endpoint, { action: "renewText", id, token }, AbortSignal.any([signal, timeout]))).ok;
        } catch {
            return false;
        }
    }, [endpoint]);

    return {
        board: endpoint && link ? { link } : null,
        elements: snapshot.elements,
        connected,
        busy,
        error: error || (id !== null && !endpoint ? "This shared board link is invalid." : ""),
        share,
        commit,
        renewTextLock,
    };
}
