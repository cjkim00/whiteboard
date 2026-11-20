"use client";

import { useRef, useState } from "react";
import ToolSelector from "./ToolSelector";
import InteractiveCanvas from "../canvases/InteractiveCanvas";
import NewElementCanvas from "../canvases/NewElementCanvas";
import StaticCanvas from "../canvases/StaticCanvas";
import { drawingTools, type DrawingSession, type StrokeStyle, type ToolSelection } from "../canvases/drawingTools";
import type { DrawTypes } from "../types/types";

export default function MainPage() {
    const [elements, setElements] = useState<DrawTypes[]>([]);
    const [preview, setPreview] = useState<DrawTypes | null>(null);
    const drawing = useRef<DrawingSession | null>(null);
    const [activeTool, setActiveTool] = useState<ToolSelection>(drawingTools[0]);
    const [style, setStyle] = useState<StrokeStyle>({ strokeColor: "#171717", strokeWidth: 3 });

    return (
        <main className="fixed inset-0 isolate bg-white">
            <div className="absolute left-3 right-3 top-3 z-10 w-fit max-w-[calc(100%-1.5rem)] rounded-lg border border-gray-200 bg-white p-2 text-gray-900 shadow-sm">
                <ToolSelector
                    activeTool={activeTool}
                    style={style}
                    canUndo={elements.length > 0 && preview === null}
                    onToolChange={setActiveTool}
                    onStyleChange={setStyle}
                    onUndo={() => setElements((previous) => previous.slice(0, -1))}
                />
            </div>
            <div className="absolute inset-0">
                <StaticCanvas elements={elements} />
                <NewElementCanvas element={preview} />
                <InteractiveCanvas
                    onStart={(point) => {
                        drawing.current = activeTool.tool.start(point, style);
                        setPreview(drawing.current.preview);
                    }}
                    onMove={(point) => {
                        if (drawing.current) setPreview(drawing.current.update(point));
                    }}
                    onFinish={(point) => {
                        if (!drawing.current) return;
                        const element = drawing.current.finish(point);
                        drawing.current = null;
                        if (element) setElements((previous) => [...previous, element]);
                        setPreview(null);
                    }}
                    onCancel={() => {
                        drawing.current = null;
                        setPreview(null);
                    }}
                />
            </div>
        </main>
    );
}
