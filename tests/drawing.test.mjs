import assert from "node:assert/strict";
import test from "node:test";
import { createTextBox, drawingTools, textTool, toolSelections } from "../app/canvases/drawingTools.ts";
import { drawElement } from "../app/canvases/renderDrawing.ts";

const style = { strokeColor: "#0055aa", strokeWidth: 8 };
const origin = { x: 20, y: 30 };

test("the Text tool creates an empty editable box at the chosen board position", () => {
    assert.ok(toolSelections.includes(textTool));
    const box = createTextBox(origin, style);
    assert.deepEqual(bounds(box), { ...origin, width: 200, height: 80 });
    assert.equal(box.type, "Text");
    assert.equal(box.text, "");
    assert.equal(box.strokeColor, style.strokeColor);
    assert.equal(box.locked, false);
});

function startTool(label, initialStyle = style) {
    const selection = drawingTools.find((entry) => entry.label === label);
    assert.ok(selection, "Tool should be available in the selector");
    return selection.tool.start(origin, initialStyle);
}

function bounds(element) {
    const { x, y, width, height } = element;
    return { x, y, width, height };
}

function recordDrawing(element) {
    const calls = [];
    const context = new Proxy({}, {
        get(target, key) {
            return target[key] ?? ((...args) => calls.push([key, ...args]));
        },
    });
    drawElement(context, element);
    return { calls, context };
}

test("Pen tap renders a filled dot using the selected color and width", () => {
    const dot = startTool("Pen").finish(origin);
    assert.deepEqual(dot.points, [{ x: 0, y: 0 }]);
    const { calls, context } = recordDrawing(dot);
    assert.deepEqual(calls, [
        ["save"], ["translate", 20, 30], ["beginPath"],
        ["arc", 0, 0, 4, 0, 2 * Math.PI], ["fill"], ["restore"],
    ]);
    assert.equal(context.fillStyle, style.strokeColor);
});

test("Pen ignores duplicate samples and keeps the preview and final path in the same position", () => {
    const gesture = startTool("Pen");
    const point = { x: 15, y: 40 };
    const preview = gesture.update(point);
    assert.deepEqual(gesture.update(point).points, [{ x: 0, y: 0 }, { x: -5, y: 10 }]);

    const stroke = gesture.finish({ x: 25, y: 25 });
    assert.deepEqual(bounds(stroke), { x: 15, y: 25, width: 10, height: 15 });
    assert.deepEqual(preview.points, [{ x: 0, y: 0 }, { x: -5, y: 10 }]);
    assert.deepEqual(stroke.points, [{ x: 5, y: 5 }, { x: 0, y: 15 }, { x: 10, y: 0 }]);

    const { calls, context } = recordDrawing(stroke);
    assert.deepEqual(calls, [
        ["save"], ["translate", 15, 25], ["beginPath"], ["moveTo", 5, 5],
        ["lineTo", 0, 15], ["lineTo", 10, 0], ["stroke"], ["restore"],
    ]);
    assert.equal(context.lineCap, "round");
    assert.equal(context.lineJoin, "round");
});

test("Circle uses the distance from the drag origin for its radius", () => {
    const gesture = startTool("Circle");
    const point = { x: 17, y: 26 };
    const circle = gesture.finish(point);
    assert.equal(circle.type, "Circle");
    assert.deepEqual(circle, gesture.update(point));
    assert.deepEqual(bounds(circle), { x: 15, y: 25, width: 10, height: 10 });
    assert.deepEqual(recordDrawing(circle).calls, [
        ["save"], ["translate", 15, 25], ["beginPath"],
        ["arc", 5, 5, 5, 0, 2 * Math.PI], ["stroke"], ["restore"],
    ]);
});

test("Rectangle previews and renders normalized bounds for drags in any direction", () => {
    for (const x of [10, 30]) {
        for (const y of [25, 35]) {
            const gesture = startTool("Rectangle");
            const rectangle = gesture.finish({ x, y });
            assert.equal(rectangle.type, "Rectangle");
            assert.deepEqual(rectangle, gesture.update({ x, y }));
            const left = Math.min(x, origin.x);
            const top = Math.min(y, origin.y);
            assert.deepEqual(bounds(rectangle), { x: left, y: top, width: 10, height: 5 });
            assert.deepEqual(recordDrawing(rectangle).calls, [
                ["save"], ["translate", left, top], ["strokeRect", 0, 0, 10, 5], ["restore"],
            ]);
        }
    }
});

test("Zero-area shapes neither render nor commit", () => {
    for (const label of ["Circle", "Rectangle"]) {
        const gesture = startTool(label);
        assert.equal(gesture.finish(origin), null);
        assert.deepEqual(recordDrawing(gesture.preview).calls, [
            ["save"], ["translate", 20, 30], ["restore"],
        ]);
    }
    const rectangle = startTool("Rectangle");
    assert.equal(rectangle.finish({ x: 25, y: 30 }), null);
    assert.equal(rectangle.finish({ x: 20, y: 35 }), null);
});

test("Every tool captures stroke settings when its gesture starts", () => {
    for (const { label } of drawingTools) {
        const selectedStyle = { ...style };
        const gesture = startTool(label, selectedStyle);
        selectedStyle.strokeColor = "#ffffff";
        selectedStyle.strokeWidth = 32;

        const element = gesture.finish({ x: 24, y: 36 });
        const { context } = recordDrawing(element);
        assert.equal(context.strokeStyle, style.strokeColor);
        assert.equal(context.lineWidth, style.strokeWidth);
    }
});
