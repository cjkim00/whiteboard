import { objectPoint } from "./objectPoint";

type _DrawObjectBase = Readonly<{
    id: string;
    x: number;
    y: number;
    strokeColor: string;
    backgroundColor: string;
    strokeWidth: number;
    opacity: number;
    width: number;
    height: number;
    created: number | null;
    locked: boolean;
}>;

export type DrawTypes = 
    | FreehandDrawElement
    | CircleDrawElement
    | RectangleDrawElement
    | TextDrawElement;


export type FreehandDrawElement = _DrawObjectBase &
    Readonly<{
        type: "Freehand";
        points: readonly objectPoint[];
    }>;

export type CircleDrawElement = _DrawObjectBase &
    Readonly<{
        type: "Circle";
    }>;

export type RectangleDrawElement = _DrawObjectBase &
    Readonly<{
        type: "Rectangle";
    }>;

export type TextDrawElement = _DrawObjectBase & Readonly<{
    type: "Text";
    text: string;
}>;
