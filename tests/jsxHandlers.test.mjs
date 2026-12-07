import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

test("JSX uses named functions for callbacks", () => {
    const inlineCallbacks = [];

    function checkDirectory(directory) {
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                checkDirectory(new URL(entry.name + "/", directory));
            } else if (entry.name.endsWith(".tsx")) {
                const file = new URL(entry.name, directory);
                const source = ts.createSourceFile(file.pathname, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);

                function visit(node, insideJsxExpression = false) {
                    if (insideJsxExpression && ts.isArrowFunction(node)) {
                        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
                        inlineCallbacks.push(file.pathname + ":" + (line + 1));
                    }
                    ts.forEachChild(node, function visitChild(child) {
                        visit(child, insideJsxExpression || ts.isJsxExpression(node));
                    });
                }

                visit(source);
            }
        }
    }

    checkDirectory(new URL("../app/", import.meta.url));
    checkDirectory(new URL("../components/", import.meta.url));
    assert.deepEqual(inlineCallbacks, []);
});
