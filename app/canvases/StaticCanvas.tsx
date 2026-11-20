import { memo } from "react";
import type { DrawTypes } from "../types/types";
import { DrawingLayer } from "./DrawingLayer";

export default memo(function StaticCanvas({ elements }: { elements: readonly DrawTypes[] }) {
    return <DrawingLayer elements={elements} />;
});
