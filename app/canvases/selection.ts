import type { objectPoint } from "../types/objectPoint";
import type { DrawTypes } from "../types/types";

export const HANDLE_SIZE = 12;
const SELECTION_PADDING = 6;

// Calculate the padded outline around the element and its stroke.
export function selectionBounds(element: DrawTypes) {
    const padding = SELECTION_PADDING + element.strokeWidth / 2;
    return {
        x: element.x - padding,
        y: element.y - padding,
        width: element.width + 2 * padding,
        height: element.height + 2 * padding,
    };
}

// Check whether the point lands on the lower-right resize handle.
export function hitsResizeHandle(element: DrawTypes, point: objectPoint) {
    const bounds = selectionBounds(element);
    return Math.abs(point.x - bounds.x - bounds.width) <= HANDLE_SIZE / 2 &&
        Math.abs(point.y - bounds.y - bounds.height) <= HANDLE_SIZE / 2;
}

// Measure the shortest distance from a point to a line segment.
function distanceToSegment(point: objectPoint, start: objectPoint, end: objectPoint) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const fraction = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
        ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
    ));
    return Math.hypot(point.x - start.x - fraction * dx, point.y - start.y - fraction * dy);
}

// Check whether a point hits an element within the stroke tolerance.
function hitsElement(element: DrawTypes, point: objectPoint) {
    const x = point.x - element.x;
    const y = point.y - element.y;
    const tolerance = element.strokeWidth / 2 + 4;
    switch (element.type) {
        case "Text":
            return false;
        case "Circle": {
            const radius = element.width / 2;
            return Math.hypot(x - radius, y - radius) <= radius + tolerance;
        }
        case "Rectangle":
            return x >= -tolerance && x <= element.width + tolerance &&
                y >= -tolerance && y <= element.height + tolerance;
        case "Freehand":
            return element.points.some((end, index) =>
                distanceToSegment({ x, y }, element.points[Math.max(0, index - 1)], end) <= tolerance,
            );
    }
}

// Pick the selected element or the topmost element under the pointer.
export function findElement(elements: readonly DrawTypes[], selected: DrawTypes | null, point: objectPoint) {
    if (selected && (hitsResizeHandle(selected, point) || hitsElement(selected, point))) {
        return selected;
    }
    for (let index = elements.length - 1; index >= 0; index--) {
        const element = elements[index];
        if (hitsElement(element, point)) {
            return element;
        }
    }
    return null;
}

// Capture the original geometry for a move or resize gesture.
export function beginTransform(element: DrawTypes, origin: objectPoint, allowResize: boolean) {
    const resizing = allowResize && hitsResizeHandle(element, origin);
    // Apply each pointer delta to the original geometry.
    return (point: objectPoint): DrawTypes => {
        const dx = point.x - origin.x;
        const dy = point.y - origin.y;
        if (dx === 0 && dy === 0) {
            return element;
        }
        if (!resizing) {
            return { ...element, x: element.x + dx, y: element.y + dy };
        }

        if (element.type === "Rectangle" || element.type === "Text") {
            return { ...element, width: Math.max(1, element.width + dx), height: Math.max(1, element.height + dy) };
        }
        if (element.type === "Circle") {
            const diameter = Math.max(1, element.width + (dx + dy) / 2);
            return { ...element, width: diameter, height: diameter };
        }
        if (element.width === 0 && element.height === 0) {
            return { ...element, strokeWidth: Math.max(1, element.strokeWidth + (dx + dy) / 2) };
        }
        const scaleX = element.width === 0 ? 1 : Math.max(1, element.width + dx) / element.width;
        const scaleY = element.height === 0 ? 1 : Math.max(1, element.height + dy) / element.height;
        return {
            ...element,
            width: element.width * scaleX,
            height: element.height * scaleY,
            points: element.points.map(({ x, y }) => ({ x: x * scaleX, y: y * scaleY })),
        };
    };
}

// Update the element with a matching ID in place in the stacking order.
export function replaceElement(elements: DrawTypes[], replacement: DrawTypes) {
    return elements.map((element) => element.id === replacement.id ? replacement : element);
}
