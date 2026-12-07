import type { DrawTypes } from "../types/types";
import { DrawingLayer } from "./DrawingLayer";
import { HANDLE_SIZE, selectionBounds } from "./selection";

const empty: readonly DrawTypes[] = [];

interface NewElementCanvasProps {
    element: DrawTypes | null;
    selected?: boolean;
    zoom: number;
}

// Show the active preview and position its selection outline at the current zoom.
export default function NewElementCanvas(props: NewElementCanvasProps) {
    const { element, selected = false, zoom } = props;
    const bounds = selected && element ? selectionBounds(element) : null;
    return (
        <>
            <DrawingLayer elements={element ? [element] : empty} zoom={zoom} />
            {bounds && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border border-blue-600"
                    style={{
                        left: bounds.x * zoom,
                        top: bounds.y * zoom,
                        width: bounds.width * zoom,
                        height: bounds.height * zoom,
                    }}
                >
                    <span
                        className="absolute bottom-0 right-0 translate-x-1/2 translate-y-1/2 border border-blue-600 bg-white"
                        style={{ width: HANDLE_SIZE * zoom, height: HANDLE_SIZE * zoom }}
                    />
                </div>
            )}
        </>
    );
}
