import type { DrawTypes, FreehandDrawElement } from "../types/types";

// Paint a freehand stroke or a dot for a single sample.
function drawFreehand(context: CanvasRenderingContext2D, element: FreehandDrawElement) {
    const [first, ...rest] = element.points;
    if (!first) {
        return;
    }

    context.beginPath();
    if (rest.length === 0) {
        context.arc(first.x, first.y, element.strokeWidth / 2, 0, 2 * Math.PI);
        context.fill();
        return;
    }

    context.moveTo(first.x, first.y);
    for (const point of rest) context.lineTo(point.x, point.y);
    context.stroke();
}

// Paint an element using its position, shape, and stroke style.
export function drawElement(context: CanvasRenderingContext2D, element: DrawTypes) {
    context.save();
    context.translate(element.x, element.y);
    context.globalAlpha = element.opacity;
    context.lineWidth = element.strokeWidth;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = element.strokeColor;
    context.fillStyle = element.strokeColor;

    switch (element.type) {
        case "Freehand":
            drawFreehand(context, element);
            break;
        case "Circle": {
            const radius = element.width / 2;
            if (radius > 0) {
                context.beginPath();
                context.arc(radius, radius, radius, 0, 2 * Math.PI);
                context.stroke();
            }
            break;
        }
        case "Rectangle":
            if (element.width > 0 && element.height > 0) {
                context.strokeRect(0, 0, element.width, element.height);
            }
            break;
    }

    context.restore();
}

export const layerClass = "absolute inset-0 block h-full w-full";
