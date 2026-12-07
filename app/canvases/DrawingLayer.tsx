"use client";

import { useLayoutEffect, useRef } from "react";
import type { DrawTypes } from "../types/types";
import { drawElement, layerClass } from "./renderDrawing";

// Keep the canvas synchronized with drawing props, viewport size, and pixel density.
function useDrawingLayer(elements: readonly DrawTypes[], zoom: number) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingRef = useRef({ elements, zoom });

    useLayoutEffect(() => {
        // Apply drawing changes before the browser repaints.
        drawingRef.current = { elements, zoom };
        const canvas = canvasRef.current;
        if (canvas) {
            paint(canvas, elements, zoom, window.devicePixelRatio);
        }
    }, [elements, zoom]);

    useLayoutEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }

        // Repaint using the latest props when the viewport or pixel density changes.
        const redraw = () => {
            const { elements, zoom } = drawingRef.current;
            paint(canvas, elements, zoom, window.devicePixelRatio);
        };
        const observer = new ResizeObserver(redraw);
        observer.observe(canvas);
        let resolution = watchResolution();

        // Watch for a change from the current device pixel ratio.
        function watchResolution() {
            const query = matchMedia("(resolution: " + window.devicePixelRatio + "dppx)");
            query.addEventListener("change", onResolutionChange);
            return query;
        }

        // Subscribe again after a density change and repaint the canvas.
        function onResolutionChange() {
            resolution.removeEventListener("change", onResolutionChange);
            resolution = watchResolution();
            redraw();
        }

        return () => {
            // Release the viewport and resolution listeners on unmount.
            observer.disconnect();
            resolution.removeEventListener("change", onResolutionChange);
        };
    }, []);

    return canvasRef;
}

// Clear the backing buffer and draw the board at the requested zoom and pixel density.
export function paint(canvas: HTMLCanvasElement, elements: readonly DrawTypes[], zoom: number, ratio: number) {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (canvas.width !== width) {
        canvas.width = width;
    }
    if (canvas.height !== height) {
        canvas.height = height;
    }

    const context = canvas.getContext("2d");
    if (!context) {
        return;
    }
    context.resetTransform();
    context.clearRect(0, 0, width, height);
    const scale = ratio * zoom;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    for (const element of elements) drawElement(context, element);
}

interface DrawingLayerProps {
    elements: readonly DrawTypes[];
    zoom: number;
}

// Render a canvas layer that paints without intercepting pointer events.
export function DrawingLayer(props: DrawingLayerProps) {
    const { elements, zoom } = props;
    const canvasRef = useDrawingLayer(elements, zoom);
    return <canvas ref={canvasRef} className={layerClass + " pointer-events-none"} aria-hidden="true" />;
}
