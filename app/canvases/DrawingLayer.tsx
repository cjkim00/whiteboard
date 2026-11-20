"use client";

import { useLayoutEffect, useRef } from "react";
import type { DrawTypes } from "../types/types";
import { drawElement, layerClass } from "./renderDrawing";

function useDrawingLayer(elements: readonly DrawTypes[]) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const elementsRef = useRef(elements);

    useLayoutEffect(() => {
        elementsRef.current = elements;
        const canvas = canvasRef.current;
        if (canvas) paint(canvas, elements);
    }, [elements]);

    useLayoutEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const redraw = () => paint(canvas, elementsRef.current);
        const observer = new ResizeObserver(redraw);
        observer.observe(canvas);
        let resolution = watchResolution();

        function watchResolution() {
            const query = matchMedia("(resolution: " + window.devicePixelRatio + "dppx)");
            query.addEventListener("change", onResolutionChange);
            return query;
        }

        function onResolutionChange() {
            resolution.removeEventListener("change", onResolutionChange);
            resolution = watchResolution();
            redraw();
        }

        return () => {
            observer.disconnect();
            resolution.removeEventListener("change", onResolutionChange);
        };
    }, []);

    return canvasRef;
}

function paint(canvas: HTMLCanvasElement, elements: readonly DrawTypes[]) {
    const bounds = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio;
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width / ratio, height / ratio);
    for (const element of elements) drawElement(context, element);
}

export function DrawingLayer({ elements }: { elements: readonly DrawTypes[] }) {
    const canvasRef = useDrawingLayer(elements);
    return <canvas ref={canvasRef} className={layerClass + " pointer-events-none"} aria-hidden="true" />;
}
