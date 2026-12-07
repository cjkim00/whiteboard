import type { ChangeEvent } from "react";
import { toolSelections, type StrokeStyle, type ToolSelection } from "../canvases/drawingTools";

interface ToolSelectorProps {
    activeTool: ToolSelection;
    style: StrokeStyle;
    canUndo: boolean;
    zoomPercent: number;
    onZoomChange(percent: number): void;
    onToolChange(tool: ToolSelection): void;
    onStyleChange(style: StrokeStyle): void;
    onUndo(): void;
}

// Render controls for drawing tools, stroke style, zoom, and undo.
export default function ToolSelector(props: ToolSelectorProps) {
    const { activeTool, style, canUndo, zoomPercent, onZoomChange, onToolChange, onStyleChange, onUndo } = props;

    function handleColorChange(event: ChangeEvent<HTMLInputElement>) {
        onStyleChange({ ...style, strokeColor: event.target.value });
    }

    function handleSizeChange(event: ChangeEvent<HTMLInputElement>) {
        onStyleChange({ ...style, strokeWidth: event.target.valueAsNumber });
    }

    function handleZoomChange(event: ChangeEvent<HTMLInputElement>) {
        onZoomChange(event.target.valueAsNumber);
    }

    function renderToolButton(selection: ToolSelection) {
        function handleToolClick() {
            onToolChange(selection);
        }

        return (
            <button
                key={selection.label}
                type="button"
                aria-pressed={activeTool === selection}
                className="rounded border px-3 py-1 aria-pressed:bg-gray-900 aria-pressed:text-white"
                onClick={handleToolClick}
            >
                {selection.label}
            </button>
        );
    }

    return (
        <div role="group" aria-label="Drawing tools" className="flex flex-wrap items-center gap-2">
            {toolSelections.map(renderToolButton)}
            <label className="flex items-center gap-2">
                Color
                <input
                    type="color"
                    className="h-8 w-10 cursor-pointer"
                    value={style.strokeColor}
                    onChange={handleColorChange}
                />
            </label>
            <label className="flex items-center gap-2">
                Size
                <input
                    type="range"
                    min={1}
                    max={32}
                    step={1}
                    aria-valuetext={style.strokeWidth + " px"}
                    value={style.strokeWidth}
                    onChange={handleSizeChange}
                />
                <span aria-hidden="true" className="w-10 tabular-nums">{style.strokeWidth} px</span>
            </label>
            <label className="flex items-center gap-2">
                Zoom
                <input
                    type="range"
                    min={25}
                    max={400}
                    step={5}
                    value={zoomPercent}
                    aria-label="Zoom"
                    aria-valuetext={zoomPercent + "%"}
                    onChange={handleZoomChange}
                />
                <span aria-hidden="true" className="w-10 tabular-nums">{zoomPercent}%</span>
            </label>
            <button
                type="button"
                className="rounded border px-3 py-1 disabled:opacity-50"
                disabled={!canUndo}
                onClick={onUndo}
            >
                Undo
            </button>
        </div>
    );
}
