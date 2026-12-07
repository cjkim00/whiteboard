import type { objectPoint } from "../types/objectPoint";

export const GRID_SPACING = 24;

// Convert a pointer position in screen pixels to a point on the board.
export function toBoardPoint(
    client: objectPoint,
    bounds: Pick<DOMRect, "left" | "top">,
    zoom: number,
): objectPoint {
    return { x: (client.x - bounds.left) / zoom, y: (client.y - bounds.top) / zoom };
}
