import type { DrawTypes } from "../types/types";
import { DrawingLayer } from "./DrawingLayer";

const empty: readonly DrawTypes[] = [];

export default function NewElementCanvas({ element }: { element: DrawTypes | null }) {
    return <DrawingLayer elements={element ? [element] : empty} />;
}
