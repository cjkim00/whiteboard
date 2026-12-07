import assert from "node:assert/strict";
import test from "node:test";
import { drawingTools, pointerTool, toolSelections } from "../app/canvases/drawingTools.ts";
import { beginTransform, findElement, replaceElement, selectionBounds } from "../app/canvases/selection.ts";

function draw(label, start, end) {
    return drawingTools.find((entry) => entry.label === label).tool
        .start(start, { strokeColor: "#000000", strokeWidth: 2 }).finish(end);
}

function handle(element) {
    const bounds = selectionBounds(element);
    return { x: bounds.x + bounds.width, y: bounds.y + bounds.height };
}

test("Pointer is registered and picks the topmost overlapping shape", () => {
    assert.ok(toolSelections.includes(pointerTool));
    const back = draw("Rectangle", { x: 0, y: 0 }, { x: 90, y: 90 });
    const front = draw("Circle", { x: 50, y: 50 }, { x: 70, y: 50 });
    assert.equal(findElement([back, front], null, { x: 50, y: 50 }), front);
    assert.equal(findElement([front], back, { x: 50, y: 50 }), back);
    assert.equal(findElement([front], back, handle(back)), back);
    assert.equal(findElement([back, front], null, { x: 200, y: 200 }), null);
});

test("Pen hit testing follows the actual line and supports dots", () => {
    const line = draw("Pen", { x: 0, y: 0 }, { x: 100, y: 100 });
    const dot = draw("Pen", { x: 10, y: 30 }, { x: 10, y: 30 });
    assert.equal(findElement([line, dot], null, { x: 49, y: 51 }), line);
    assert.equal(findElement([line, dot], null, { x: 0, y: 100 }), null);
    assert.equal(findElement([line, dot], null, { x: 12, y: 30 }), dot);
});

test("Moving an element preserves its size, identity, and original stacking order", () => {
    const back = draw("Rectangle", { x: 0, y: 0 }, { x: 30, y: 40 });
    const front = draw("Circle", { x: 50, y: 50 }, { x: 70, y: 50 });
    const origin = handle(back);
    const move = beginTransform(back, origin, false);
    assert.equal(move(origin), back);
    const moved = move({ x: origin.x + 10, y: origin.y - 15 });
    assert.deepEqual(moved, { ...back, x: 10, y: -15 });
    const board = replaceElement([back, front], moved);
    assert.equal(board[0], moved);
    assert.equal(board[1], front);
});

test("Resizing adjusts rectangle dimensions independently and keeps circles round", () => {
    const rectangle = draw("Rectangle", { x: 0, y: 0 }, { x: 30, y: 40 });
    const circle = draw("Circle", { x: 50, y: 50 }, { x: 70, y: 50 });
    for (const [element, size] of [[rectangle, [50, 50]], [circle, [55, 55]]]) {
        const origin = handle(element);
        const resize = beginTransform(element, origin, true);
        const result = resize({ x: origin.x + 20, y: origin.y + 10 });
        assert.deepEqual([result.width, result.height], size);
        assert.deepEqual([result.x, result.y], [element.x, element.y]);
        const minimum = resize({ x: origin.x - 200, y: origin.y - 200 });
        assert.deepEqual([minimum.width, minimum.height], [1, 1]);
    }
});

test("Resizing a freehand stroke scales points and a dot increases its diameter", () => {
    const line = draw("Pen", { x: 0, y: 0 }, { x: 10, y: 20 });
    const origin = handle(line);
    const resized = beginTransform(line, origin, true)({ x: origin.x + 10, y: origin.y + 10 });
    assert.deepEqual(resized.points, [{ x: 0, y: 0 }, { x: 20, y: 30 }]);
    const dot = draw("Pen", { x: 1, y: 1 }, { x: 1, y: 1 });
    const corner = handle(dot);
    assert.equal(beginTransform(dot, corner, true)({ x: corner.x + 2, y: corner.y + 2 }).strokeWidth, 4);
});
