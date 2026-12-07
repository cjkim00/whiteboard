import type { DrawTypes, TextDrawElement } from "./types";

export const MAX_BOARD_TEXT_LENGTH = 1000;
export const TEXT_LOCK_RENEWAL_MS = 10_000;

export type BoardSnapshot = { revision: number; elements: DrawTypes[] };

export type BoardChange =
    | { action: "add" | "update"; element: DrawTypes }
    | { action: "remove"; id: string }
    | { action: "createText"; element: TextDrawElement; token: string }
    | { action: "editText" | "renewText"; id: string; token: string }
    | { action: "finishText"; id: string; token: string; text: string };

export function isBoardId(value: unknown): value is string {
    return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

export function boardLinkForJoin(value: string, current: string) {
    const url = URL.parse(value.trim());
    const page = new URL(current);
    const id = url?.searchParams.get("board");
    if (!url || url.origin !== page.origin || url.pathname !== page.pathname || !isBoardId(id)) {
        return null;
    }
    page.search = "";
    page.hash = "";
    page.searchParams.set("board", id);
    return { href: page.href, endpoint: "/api/boards?board=" + id };
}
