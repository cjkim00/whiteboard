"use client";

import { useRef, type PointerEvent } from "react";
import type { objectPoint } from "../types/objectPoint";
import { layerClass } from "./renderDrawing";

type InteractiveCanvasProps = {
    onStart(point: objectPoint): void;
    onMove(point: objectPoint): void;
    onFinish(point: objectPoint): void;
    onCancel(): void;
};

function boardPoint(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
    };
}

export default function InteractiveCanvas({ onStart, onMove, onFinish, onCancel }: InteractiveCanvasProps) {
    const activePointer = useRef<number | null>(null);

    function cancel(event: PointerEvent<HTMLCanvasElement>) {
        if (activePointer.current !== event.pointerId) return;
        activePointer.current = null;
        onCancel();
    }

    return (
        <canvas
            className={layerClass + " touch-none cursor-crosshair"}
            aria-label="Whiteboard drawing area"
            onPointerDown={(event) => {
                if (activePointer.current !== null || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                activePointer.current = event.pointerId;
                onStart(boardPoint(event));
            }}
            onPointerMove={(event) => {
                if (activePointer.current === event.pointerId) onMove(boardPoint(event));
            }}
            onPointerUp={(event) => {
                if (activePointer.current !== event.pointerId) return;
                activePointer.current = null;
                onFinish(boardPoint(event));
            }}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
        />
    );
}
