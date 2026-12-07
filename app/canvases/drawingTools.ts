import type { FreehandDrawElement, DrawTypes, TextDrawElement } from "../types/types";
import type { objectPoint } from "../types/objectPoint";

export type DrawingSession = {
    preview: DrawTypes;
    update(point: objectPoint): DrawTypes;
    finish(point: objectPoint): DrawTypes | null;
};

export type StrokeStyle = Pick<DrawTypes, "strokeColor" | "strokeWidth">;

type DrawingTool = {
    start(point: objectPoint, style: StrokeStyle): DrawingSession;
};

// Create the shared fields for a new drawing element.
function elementBase(origin: objectPoint, style: StrokeStyle) {
    return {
        id: crypto.randomUUID(),
        x: origin.x,
        y: origin.y,
        width: 0,
        height: 0,
        ...style,
        backgroundColor: "transparent",
        opacity: 1,
        created: Date.now(),
        locked: false,
    };
}

const freehandTool: DrawingTool = {
    // Start a freehand stroke at the initial pointer position.
    start(origin, style) {
        let stroke: FreehandDrawElement = {
            ...elementBase(origin, style),
            type: "Freehand",
            points: [{ x: 0, y: 0 }],
        };

        // Append the latest sample unless it duplicates the previous point.
        function update(point: objectPoint) {
            const relativePoint = { x: point.x - origin.x, y: point.y - origin.y };
            const last = stroke.points[stroke.points.length - 1];
            if (last.x !== relativePoint.x || last.y !== relativePoint.y) {
                stroke = { ...stroke, points: [...stroke.points, relativePoint] };
            }
            return stroke;
        }

        return {
            preview: stroke,
            update,
            // Record the last sample and normalize the stroke to its final bounds.
            finish(point) {
                update(point);
                let left = 0;
                let top = 0;
                let right = 0;
                let bottom = 0;
                for (const sample of stroke.points) {
                    left = Math.min(left, sample.x);
                    top = Math.min(top, sample.y);
                    right = Math.max(right, sample.x);
                    bottom = Math.max(bottom, sample.y);
                }
                return {
                    ...stroke,
                    x: origin.x + left,
                    y: origin.y + top,
                    width: right - left,
                    height: bottom - top,
                    points: stroke.points.map(({ x, y }) => ({ x: x - left, y: y - top })),
                };
            },
        };
    },
};

type ShapeType = "Circle" | "Rectangle";
type Bounds = Pick<DrawTypes, "x" | "y" | "width" | "height">;

// Build a drawing tool that derives shape bounds from the drag.
function shapeTool(type: ShapeType, boundsFor: (origin: objectPoint, point: objectPoint) => Bounds): DrawingTool {
    return {
        // Start a shape with the current stroke style and drag origin.
        start(origin, style) {
            const base = elementBase(origin, style);
            // Recalculate the shape bounds for the latest pointer position.
            const update = (point: objectPoint): DrawTypes => ({ ...base, ...boundsFor(origin, point), type });
            return {
                preview: update(origin),
                update,
                // Commit the final shape when it has a drawable area.
                finish(point) {
                    const element = update(point);
                    return element.width > 0 && element.height > 0 ? element : null;
                },
            };
        },
    };
}

// Derive circle bounds from the distance between center and pointer.
const circleTool = shapeTool("Circle", (center, point) => {
    const radius = Math.hypot(point.x - center.x, point.y - center.y);
    return { x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 };
});

// Normalize rectangle bounds for drags in every direction.
const rectangleTool = shapeTool("Rectangle", (origin, point) => ({
    x: Math.min(origin.x, point.x),
    y: Math.min(origin.y, point.y),
    width: Math.abs(point.x - origin.x),
    height: Math.abs(point.y - origin.y),
}));

export const drawingTools = [
    { label: "Pen", tool: freehandTool },
    { label: "Circle", tool: circleTool },
    { label: "Rectangle", tool: rectangleTool },
] as const;

export const pointerTool = { label: "Pointer", tool: null } as const;
export const textTool = { label: "Text", tool: null } as const;
export const toolSelections = [...drawingTools, textTool, pointerTool] as const;

export function createTextBox(origin: objectPoint, style: StrokeStyle): TextDrawElement {
    return { ...elementBase(origin, style), type: "Text", width: 200, height: 80, text: "" };
}

export type ToolSelection = (typeof toolSelections)[number];
