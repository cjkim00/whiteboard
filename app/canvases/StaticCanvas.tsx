import { memo } from "react";
import type { DrawTypes } from "../types/types";
import { DrawingLayer } from "./DrawingLayer";

interface StaticCanvasProps {
    elements: readonly DrawTypes[];
    zoom: number;
}

// Redraw committed elements when their content or zoom changes.
export default memo(function StaticCanvas(props: StaticCanvasProps) {
    return <DrawingLayer elements={props.elements} zoom={props.zoom} />;
});
