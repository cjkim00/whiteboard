"use client";

import { useRef, type PointerEvent } from "react";
import type { objectPoint } from "../types/objectPoint";
import { layerClass } from "./renderDrawing";
import { toBoardPoint } from "./viewport";

interface InteractiveCanvasProps {
    cursor: "crosshair" | "default";
    zoom: number;
    onStart(point: objectPoint): void;
    onMove(point: objectPoint): void;
    onFinish(point: objectPoint): void;
    onCancel(): void;
}

// Capture one pointer at a time and dispatch its gestures in board coordinates.
export default function InteractiveCanvas(props: InteractiveCanvasProps) {
    const { cursor, zoom, onStart, onMove, onFinish, onCancel } = props;
    const activePointer = useRef<number | null>(null);

    // Convert a canvas pointer event to an unscaled board position.
    function boardPoint(event: PointerEvent<HTMLCanvasElement>) {
        const bounds = event.currentTarget.getBoundingClientRect();
        return toBoardPoint({ x: event.clientX, y: event.clientY }, bounds, zoom);
    }

    // Cancel the gesture only when the captured pointer is interrupted.
    function cancel(event: PointerEvent<HTMLCanvasElement>) {
        if (activePointer.current !== event.pointerId) {
            return;
        }
        activePointer.current = null;
        onCancel();
    }

    function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
        // Capture the first primary-button press for the gesture.
        if (activePointer.current !== null || event.button !== 0) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        activePointer.current = event.pointerId;
        onStart(boardPoint(event));
        event.currentTarget.focus();
    }

    function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
        // Track movement from the active pointer.
        if (activePointer.current === event.pointerId) {
            onMove(boardPoint(event));
        }
    }

    function handlePointerUp(event: PointerEvent<HTMLCanvasElement>) {
        // Finish the gesture and clear its pointer ID.
        if (activePointer.current !== event.pointerId) {
            return;
        }
        activePointer.current = null;
        onFinish(boardPoint(event));
    }

    return (
        <canvas
            className={layerClass + " touch-none outline-none"}
            tabIndex={-1}
            style={{ cursor }}
            aria-label="Whiteboard drawing area"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
        />
    );
}
