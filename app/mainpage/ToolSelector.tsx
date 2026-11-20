import { drawingTools, type StrokeStyle, type ToolSelection } from "../canvases/drawingTools";

type ToolSelectorProps = {
    activeTool: ToolSelection;
    style: StrokeStyle;
    canUndo: boolean;
    onToolChange(tool: ToolSelection): void;
    onStyleChange(style: StrokeStyle): void;
    onUndo(): void;
};

export default function ToolSelector({
    activeTool, style, canUndo, onToolChange, onStyleChange, onUndo,
}: ToolSelectorProps) {
    return (
        <div role="group" aria-label="Drawing tools" className="flex flex-wrap items-center gap-2">
            {drawingTools.map((selection) => (
                <button
                    key={selection.label}
                    type="button"
                    aria-pressed={activeTool === selection}
                    className="rounded border px-3 py-1 aria-pressed:bg-gray-900 aria-pressed:text-white"
                    onClick={() => onToolChange(selection)}
                >
                    {selection.label}
                </button>
            ))}
            <label className="flex items-center gap-2">
                Color
                <input
                    type="color"
                    className="h-8 w-10 cursor-pointer"
                    value={style.strokeColor}
                    onChange={(event) => onStyleChange({ ...style, strokeColor: event.target.value })}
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
                    onChange={(event) => onStyleChange({ ...style, strokeWidth: event.target.valueAsNumber })}
                />
                <span aria-hidden="true" className="w-10 tabular-nums">{style.strokeWidth} px</span>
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
