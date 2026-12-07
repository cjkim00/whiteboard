import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { toBoardPoint } from "../app/canvases/viewport.ts";

// Transpile app JSX and resolve extensionless imports for Node's test runner.
function loadCanvasComponents() {
    const app = new URL("../app/", import.meta.url);
    return registerHooks({
        resolve(specifier, context, nextResolve) {
            if (context.parentURL?.startsWith(app.href) && specifier.startsWith(".")) {
                for (const extension of [".ts", ".tsx"]) {
                    if (existsSync(new URL(specifier + extension, context.parentURL))) {
                        return nextResolve(specifier + extension, context);
                    }
                }
            }
            return nextResolve(specifier, context);
        },
        load(url, context, nextLoad) {
            if (!url.startsWith(app.href) || !url.endsWith(".tsx")) {
                return nextLoad(url, context);
            }
            const source = readFileSync(new URL(url), "utf8");
            const { outputText } = ts.transpileModule(source, {
                compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
            });
            return { format: "module", source: outputText, shortCircuit: true };
        },
    });
}

test("StaticCanvas forwards committed elements to the shared drawing layer", async () => {
    const hooks = loadCanvasComponents();
    try {
        const { default: StaticCanvas } = await import("../app/canvases/StaticCanvas.tsx");
        const { DrawingLayer } = await import("../app/canvases/DrawingLayer.tsx");
        const elements = Object.freeze([{ id: "committed-element" }]);

        const layer = StaticCanvas.type({ elements, zoom: 2 });
        assert.equal(layer.type, DrawingLayer);
        assert.equal(layer.props.elements, elements);
        assert.equal(layer.props.zoom, 2);
    } finally {
        hooks.deregister();
    }
});

test("NewElementCanvas reads the element and optional selection flag from props", async () => {
    const hooks = loadCanvasComponents();
    try {
        const { default: NewElementCanvas } = await import("../app/canvases/NewElementCanvas.tsx");
        const { DrawingLayer } = await import("../app/canvases/DrawingLayer.tsx");
        const element = { x: 10, y: 20, width: 30, height: 40, strokeWidth: 2 };

        const [layer, defaultOverlay] = NewElementCanvas({ element, zoom: 2 }).props.children;
        assert.equal(layer.type, DrawingLayer);
        assert.deepEqual(layer.props.elements, [element]);
        assert.equal(layer.props.zoom, 2);
        assert.equal(defaultOverlay, null);

        const [, selectedOverlay] = NewElementCanvas({ element, selected: true, zoom: 2 }).props.children;
        assert.deepEqual(selectedOverlay.props.style, { left: 6, top: 26, width: 88, height: 108 });
        assert.deepEqual(selectedOverlay.props.children.props.style, { width: 24, height: 24 });
    } finally {
        hooks.deregister();
    }
});

test("a text box focuses its editor, commits on blur or Enter, and blocks peers while locked", async (t) => {
    const hooks = loadCanvasComponents();
    try {
        const { default: BoardTextBox } = await import("../app/mainpage/BoardTextBox.tsx");
        const element = { x: 10, y: 20, width: 200, height: 80, text: "Saved", locked: true };
        const onFinish = t.mock.fn();
        const onEdit = t.mock.fn();
        const props = { element, zoom: 2, editing: true, canEdit: true, onFinish, onEdit };
        const editor = BoardTextBox(props);
        assert.equal(editor.type, "textarea");
        assert.equal(editor.props.autoFocus, true);
        assert.equal(editor.props.defaultValue, "Saved");
        assert.equal(editor.props.style.left, 20);
        assert.equal(editor.props.style.width, 400);
        const target = { value: "New text", blur: () => editor.props.onBlur({ currentTarget: target }) };
        const preventDefault = t.mock.fn();
        const enter = { key: "Enter", nativeEvent: { isComposing: false }, currentTarget: target, preventDefault };
        editor.props.onKeyDown({ ...enter, nativeEvent: { isComposing: true } });
        assert.equal(onFinish.mock.callCount(), 0);
        editor.props.onKeyDown(enter);
        assert.equal(preventDefault.mock.callCount(), 1);
        editor.props.onBlur({ currentTarget: { value: "Clicked away" } });
        assert.deepEqual(onFinish.mock.calls.map((call) => call.arguments), [["New text"], ["Clicked away"]]);

        const locked = BoardTextBox({ ...props, editing: false });
        assert.equal(locked.type, "button");
        assert.equal(locked.props.disabled, true);
        const unlockedElement = { ...element, locked: false };
        const unlocked = BoardTextBox({ ...props, element: unlockedElement, editing: false });
        assert.equal(unlocked.props.disabled, false);
        unlocked.props.onClick();
        assert.deepEqual(onEdit.mock.calls[0].arguments, [unlockedElement]);
    } finally {
        hooks.deregister();
    }
});


test("pointer coordinates account for the canvas offset and zoom in either direction", () => {
    const bounds = { left: 30, top: 20 };
    assert.deepEqual(toBoardPoint({ x: 70, y: 60 }, bounds, 2), { x: 20, y: 20 });
    assert.deepEqual(toBoardPoint({ x: 70, y: 60 }, bounds, 0.5), { x: 80, y: 80 });
});

test("the Share dialog offers a Copy button and writes the full board URL to the clipboard", async () => {
    const hooks = loadCanvasComponents();
    try {
        const { default: ShareBoardLink, copyBoardLink } = await import("../app/mainpage/ShareBoardLink.tsx");
        const link = "https://whiteboard.example/mainpage?board=123";
        const copied = [];
        const clipboard = {
            async writeText(value) {
                copied.push(value);
            },
        };
        async function handleCopy() {
            return copyBoardLink(link, clipboard);
        }
        const view = ShareBoardLink({ link, message: "", onCopy: handleCopy });
        const [, controls] = view.props.children;
        const [input, button] = controls.props.children;
        assert.equal(input.props.value, link);
        assert.equal(button.props.children, "Copy");
        assert.equal(await button.props.onClick(), "Link copied.");
        assert.deepEqual(copied, [link]);
        assert.match(await copyBoardLink(link, undefined), /copy it manually/);
        assert.match(await copyBoardLink(link, {
            async writeText() {
                throw new Error("Permission denied");
            },
        }), /copy it manually/);
    } finally {
        hooks.deregister();
    }
});

test("canvas painting clears the full buffer and scales drawings by zoom and pixel density", async () => {
    const hooks = loadCanvasComponents();
    try {
        const { paint } = await import("../app/canvases/DrawingLayer.tsx");
        const calls = [];
        const context = {
            resetTransform: () => calls.push(["reset"]),
            clearRect: (...args) => calls.push(["clear", ...args]),
            setTransform: (...args) => calls.push(["transform", ...args]),
        };
        const canvas = {
            getBoundingClientRect: () => ({ width: 300, height: 200 }),
            getContext: () => context,
        };
        paint(canvas, [], 0.5, 2);
        assert.equal(canvas.width, 600);
        assert.equal(canvas.height, 400);
        assert.deepEqual(calls, [
            ["reset"],
            ["clear", 0, 0, 600, 400],
            ["transform", 1, 0, 0, 1, 0, 0],
        ]);
    } finally {
        hooks.deregister();
    }
});

test("the board starts with a grid and the zoom slider displays and reports percentages", async () => {
    const hooks = loadCanvasComponents();
    try {
        const { default: MainPage } = await import("../app/mainpage/page.tsx");
        const { default: ToolSelector } = await import("../app/mainpage/ToolSelector.tsx");
        const { drawingTools } = await import("../app/canvases/drawingTools.ts");
        const markup = renderToStaticMarkup(createElement(MainPage));
        assert.match(markup, /background-image:linear-gradient/);
        assert.match(markup, /background-size:24px 24px/);
        assert.match(markup, /aria-label="Zoom" aria-valuetext="100%"/);
        assert.match(markup, />Share<\/button>/);
        assert.match(markup, />Join<\/button>/);
        assert.match(markup, />Text<\/button>/);
        assert.match(markup, /<dialog[^>]*aria-labelledby="board-dialog-title"/);
        assert.match(markup, /<canvas[^>]*aria-label="Whiteboard drawing area"/);

        const changes = [];
        const toolbar = ToolSelector({
            activeTool: drawingTools[0],
            style: { strokeWidth: 3 },
            zoomPercent: 150,
            onZoomChange: (percent) => changes.push(percent),
        });
        const zoomLabel = toolbar.props.children.find((child) => child.props?.children[0] === "Zoom");
        const [, slider, readout] = zoomLabel.props.children;
        assert.equal(slider.props.value, 150);
        assert.equal(slider.props["aria-valuetext"], "150%");
        assert.equal(readout.props.children.join(""), "150%");
        slider.props.onChange({ target: { valueAsNumber: 175 } });
        assert.deepEqual(changes, [175]);
    } finally {
        hooks.deregister();
    }
});
