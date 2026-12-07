import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === "../../types/sharedBoard") {
            return nextResolve(specifier + ".ts", context);
        }
        return nextResolve(specifier, context);
    },
});
const { GET, HEAD, POST } = await import("../app/api/boards/route.ts");
hooks.deregister();
const { boardLinkForJoin, MAX_BOARD_TEXT_LENGTH, TEXT_LOCK_RENEWAL_MS } = await import("../app/types/sharedBoard.ts");

const endpoint = "http://localhost/api/boards";

function post(action, url = endpoint) {
    return POST(new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
    }));
}

function rectangle() {
    return {
        id: crypto.randomUUID(), type: "Rectangle", x: 0, y: 0, width: 20, height: 30,
        strokeWidth: 3, strokeColor: "#111111", backgroundColor: "transparent",
        opacity: 1, created: Date.now(), locked: false,
    };
}

async function openBoard(elements = []) {
    const response = await post({ action: "create", elements });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    return endpoint + "?board=" + id;
}

async function readSnapshot(reader) {
    const { value, done } = await reader.read();
    assert.equal(done, false);
    const frame = new TextDecoder().decode(value);
    assert.match(frame, /^data: .*\n\n$/);
    return JSON.parse(frame.slice(6));
}

test("a generated share URL resolves to the same room from the Join form", async () => {
    const url = await openBoard([rectangle()]);
    const board = new URL(url).searchParams.get("board");
    const page = "http://localhost/mainpage";
    const link = page + "?board=" + board;
    const destination = boardLinkForJoin(" " + link + " ", page);
    assert.deepEqual(destination, { href: link, endpoint: "/api/boards?board=" + board });
    assert.equal(HEAD(new Request(new URL(destination.endpoint, page))).status, 204);
    assert.equal(HEAD(new Request(endpoint + "?board=" + crypto.randomUUID())).status, 404);
    assert.equal(boardLinkForJoin(link.replace("localhost", "example.com"), page), null);
    assert.equal(boardLinkForJoin(link.replace("/mainpage", "/login"), page), null);
    assert.equal(boardLinkForJoin(page + "?board=invalid", page), null);
});

test("two subscribers receive the same drawing, edits and removals and a returning subscriber gets current state", async (t) => {
    const seed = rectangle();
    const url = await openBoard([seed]);
    const response = GET(new Request(url));
    const peer = GET(new Request(url));
    assert.equal(response.headers.get("content-type"), "text/event-stream");
    const first = response.body.getReader();
    const second = peer.body.getReader();
    t.after(() => Promise.all([first.cancel(), second.cancel()]));
    for (const reader of [first, second]) {
        assert.deepEqual(await readSnapshot(reader), { revision: 0, elements: [seed] });
    }

    const added = rectangle();
    const moved = { ...seed, x: 45 };
    const changes = [
        [{ action: "add", element: added }, [seed, added]],
        [{ action: "update", element: moved }, [moved, added]],
        [{ action: "remove", id: added.id }, [moved]],
    ];
    for (const [index, [change, elements]] of changes.entries()) {
        const response = await post(change, url);
        assert.equal(response.status, 200);
        const snapshot = { revision: index + 1, elements };
        assert.deepEqual(await response.json(), snapshot);
        assert.deepEqual(await readSnapshot(first), snapshot);
        assert.deepEqual(await readSnapshot(second), snapshot);
    }

    await second.cancel();
    const returning = GET(new Request(url)).body.getReader();
    t.after(() => returning.cancel());
    assert.deepEqual(await readSnapshot(returning), { revision: 3, elements: [moved] });
});

test("rooms isolate concurrent additions and reject invalid or conflicting operations", async (t) => {
    const url = await openBoard();
    const other = await openBoard();
    const otherReader = GET(new Request(other)).body.getReader();
    t.after(() => otherReader.cancel());
    const first = rectangle();
    const second = rectangle();
    const results = await Promise.all([
        post({ action: "add", element: first }, url),
        post({ action: "add", element: second }, url),
    ]);
    assert.deepEqual(results.map((result) => result.status), [200, 200]);
    assert.equal((await post({ action: "add", element: first }, url)).status, 409);
    assert.equal((await post({ action: "update", element: rectangle() }, url)).status, 409);
    assert.equal((await post({ action: "add", element: { ...rectangle(), strokeWidth: "3" } }, url)).status, 400);
    assert.equal((await post({ action: "create", elements: [first, first] })).status, 400);
    assert.equal(GET(new Request(endpoint + "?board=" + crypto.randomUUID())).status, 404);
    assert.deepEqual(await readSnapshot(otherReader), { revision: 0, elements: [] });

    const reader = GET(new Request(url)).body.getReader();
    t.after(() => reader.cancel());
    const snapshot = await readSnapshot(reader);
    assert.equal(snapshot.revision, 2);
    assert.deepEqual(new Set(snapshot.elements.map((element) => element.id)), new Set([first.id, second.id]));
});

test("text creation locks the box atomically and peers receive the lock and saved text", async (t) => {
    const url = await openBoard();
    const reader = GET(new Request(url)).body.getReader();
    t.after(() => reader.cancel());
    await readSnapshot(reader);
    const element = { ...rectangle(), type: "Text", text: "" };
    const { id } = element;
    const owner = crypto.randomUUID();
    const peer = crypto.randomUUID();
    assert.equal((await post({ action: "createText", element, token: owner }, url)).status, 200);
    assert.deepEqual(await readSnapshot(reader), { revision: 1, elements: [{ ...element, locked: true }] });
    assert.equal((await post({ action: "editText", id, token: peer }, url)).status, 409);
    assert.equal((await post({ action: "renewText", id, token: peer }, url)).status, 409);
    assert.equal((await post({ action: "remove", id }, url)).status, 409);
    assert.equal((await post({ action: "update", element: { ...element, type: "Rectangle" } }, url)).status, 409);
    assert.equal((await post({ action: "finishText", id, token: peer, text: "Other edit" }, url)).status, 409);
    assert.equal((await post({ action: "finishText", id, token: owner, text: "x".repeat(MAX_BOARD_TEXT_LENGTH + 1) }, url)).status, 400);
    assert.equal((await post({ action: "finishText", id, token: owner, text: "Saved" }, url)).status, 200);
    assert.deepEqual(await readSnapshot(reader), { revision: 2, elements: [{ ...element, text: "Saved" }] });

    const contenders = [peer, crypto.randomUUID()];
    const responses = await Promise.all(contenders.map((token) => post({ action: "editText", id, token }, url)));
    const winner = responses.findIndex((response) => response.status === 200);
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
    const snapshot = await responses[winner].json();
    assert.deepEqual(snapshot.elements[0], { ...element, text: "Saved", locked: true });
    assert.equal((await post({ action: "finishText", id, token: contenders[winner], text: "Peer edit" }, url)).status, 200);
});

test("a shared text lock can be renewed and expires when its editor leaves", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const element = { ...rectangle(), type: "Text", text: "Original" };
    const url = await openBoard([element]);
    const { id } = element;
    const owner = crypto.randomUUID();
    const peer = crypto.randomUUID();
    assert.equal((await post({ action: "editText", id, token: owner }, url)).status, 200);
    t.mock.timers.tick(2 * TEXT_LOCK_RENEWAL_MS);
    assert.equal((await post({ action: "renewText", id, token: owner }, url)).status, 204);
    t.mock.timers.tick(2 * TEXT_LOCK_RENEWAL_MS);
    assert.equal((await post({ action: "editText", id, token: peer }, url)).status, 409);
    t.mock.timers.tick(TEXT_LOCK_RENEWAL_MS);
    assert.equal((await post({ action: "finishText", id, token: owner, text: "Stale edit" }, url)).status, 409);
    const reopened = await post({ action: "editText", id, token: peer }, url);
    assert.equal(reopened.status, 200);
    assert.equal((await reopened.json()).elements[0].text, "Original");
    assert.equal((await post({ action: "finishText", id, token: peer, text: "New edit" }, url)).status, 200);
});
