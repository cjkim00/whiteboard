"use client";

import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import ToolSelector from "./ToolSelector";
import BoardTextBox from "./BoardTextBox";
import ShareBoardLink, { copyBoardLink } from "./ShareBoardLink";
import { useSharedBoard } from "./useSharedBoard";
import InteractiveCanvas from "../canvases/InteractiveCanvas";
import NewElementCanvas from "../canvases/NewElementCanvas";
import StaticCanvas from "../canvases/StaticCanvas";
import { createTextBox, drawingTools, pointerTool, textTool, type DrawingSession, type StrokeStyle, type ToolSelection } from "../canvases/drawingTools";
import { beginTransform, findElement, replaceElement } from "../canvases/selection";
import { GRID_SPACING } from "../canvases/viewport";
import type { objectPoint } from "../types/objectPoint";
import type { DrawTypes, TextDrawElement } from "../types/types";
import { boardLinkForJoin, TEXT_LOCK_RENEWAL_MS } from "../types/sharedBoard";

// Coordinate the toolbar, drawing layers, and active board gesture.
export default function MainPage() {
    const [localElements, setLocalElements] = useState<DrawTypes[]>([]);
    const shared = useSharedBoard();
    const elements = shared.board ? shared.elements : localElements;
    const editable = !shared.busy && (!shared.board || shared.connected);
    const [addedIds, setAddedIds] = useState<string[]>([]);
    const dialog = useRef<HTMLDialogElement>(null);
    const [dialogMode, setDialogMode] = useState<"share" | "join">("share");
    const [copyMessage, setCopyMessage] = useState("");
    const [joinError, setJoinError] = useState("");
    const [joining, setJoining] = useState(false);
    const [preview, setPreview] = useState<DrawTypes | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const transform = useRef<ReturnType<typeof beginTransform> | null>(null);
    const drawing = useRef<DrawingSession | null>(null);
    const textOrigin = useRef<objectPoint | null>(null);
    const [textEdit, setTextEdit] = useState<{ id: string; token: string | null } | null>(null);
    const [textError, setTextError] = useState("");
    const renewTextLock = shared.renewTextLock;
    const [activeTool, setActiveTool] = useState<ToolSelection>(drawingTools[0]);
    const [style, setStyle] = useState<StrokeStyle>({ strokeColor: "#171717", strokeWidth: 3 });
    const [zoomPercent, setZoomPercent] = useState(100);
    const zoom = zoomPercent / 100;
    const gridSpacing = GRID_SPACING * zoom;

    const selected = elements.find((element) => element.id === selectedId) ?? null;
    const undoId = shared.board
        ? addedIds.findLast((id) => elements.some((element) => element.id === id))
        : elements.at(-1)?.id;
    const staticElements = useMemo(
        () => elements.filter((element) => element.type !== "Text" && element.id !== selectedId),
        [elements, selectedId],
    );

    useEffect(function keepTextLock() {
        if (!textEdit?.token) {
            return;
        }
        const { id, token } = textEdit;
        const request = new AbortController();
        const heartbeat = setInterval(async function renew() {
            if (!await renewTextLock(id, token, request.signal) && !request.signal.aborted) {
                setTextEdit(null);
                setTextError("The text box lock was lost. Open the text box to edit it again.");
            }
        }, TEXT_LOCK_RENEWAL_MS);
        return function stopRenewing() {
            clearInterval(heartbeat);
            request.abort();
        };
    }, [textEdit, renewTextLock]);

    // Discard the active gesture and its temporary preview.
    function clearGesture() {
        drawing.current = null;
        transform.current = null;
        textOrigin.current = null;
        setPreview(null);
    }

    function handleZoomChange(percent: number) {
        // Cancel any active gesture before changing its coordinate scale.
        clearGesture();
        setZoomPercent(percent);
    }

    function handleToolChange(tool: ToolSelection) {
        // Clear the gesture and selection before switching tools.
        if (tool === activeTool) {
            return;
        }
        clearGesture();
        setSelectedId(null);
        setActiveTool(tool);
    }

    async function handleUndo() {
        // Remove the most recently committed drawing.
        if (!editable || !undoId || textEdit) {
            return;
        }
        setSelectedId(null);
        if (shared.board) {
            if (await shared.commit({ action: "remove", id: undoId })) {
                setAddedIds((previous) => previous.filter((id) => id !== undoId));
            }
        } else {
            setLocalElements((previous) => previous.slice(0, -1));
        }
    }

    async function openTextBox(element: TextDrawElement, creating: boolean) {
        if (!editable || textEdit || element.locked) {
            return;
        }
        setTextError("");
        setSelectedId(null);
        if (shared.board) {
            const token = crypto.randomUUID();
            const snapshot = await shared.commit(creating
                ? { action: "createText", element, token }
                : { action: "editText", id: element.id, token });
            if (!snapshot) {
                return;
            }
            if (creating) {
                setAddedIds((previous) => [...previous, element.id]);
            }
            setTextEdit({ id: element.id, token });
        } else {
            if (creating) {
                setLocalElements((previous) => [...previous, element]);
            }
            setTextEdit({ id: element.id, token: null });
        }
    }

    function handleEditText(element: TextDrawElement) {
        void openTextBox(element, false);
    }

    function handleFinishText(text: string) {
        if (!textEdit) {
            return;
        }
        const { id, token } = textEdit;
        setTextEdit(null);
        if (token) {
            void shared.commit({ action: "finishText", id, token, text });
        } else {
            setLocalElements((previous) => previous.map((element) =>
                element.id === id && element.type === "Text" ? { ...element, text } : element,
            ));
        }
    }

    function renderTextBox(element: DrawTypes) {
        if (element.type !== "Text") {
            return null;
        }
        return (
            <BoardTextBox
                key={element.id}
                element={element}
                zoom={zoom}
                editing={textEdit?.id === element.id}
                canEdit={editable && (activeTool === pointerTool || activeTool === textTool)}
                onEdit={handleEditText}
                onFinish={handleFinishText}
            />
        );
    }

    async function handleShare() {
        clearGesture();
        setCopyMessage("");
        setDialogMode("share");
        dialog.current?.showModal();
        if (!shared.board && await shared.share(localElements)) {
            setAddedIds(localElements.map((element) => element.id));
        }
    }

    async function handleCopy() {
        if (shared.board) {
            setCopyMessage(await copyBoardLink(shared.board.link, navigator.clipboard));
        }
    }

    function handleJoin() {
        clearGesture();
        setJoinError("");
        setDialogMode("join");
        dialog.current?.showModal();
    }

    function closeDialog() {
        dialog.current?.close();
    }

    async function submitJoin(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        if (joining) {
            return;
        }
        const input = new FormData(event.currentTarget).get("link");
        const destination = typeof input === "string" ? boardLinkForJoin(input, window.location.href) : null;
        if (!destination) {
            setJoinError("Enter a shared board URL from this server.");
            return;
        }
        setJoining(true);
        setJoinError("");
        try {
            const response = await fetch(destination.endpoint, { method: "HEAD", cache: "no-store" });
            if (!dialog.current?.open) {
                return;
            }
            if (response.ok) {
                if (shared.board?.link === destination.href) {
                    closeDialog();
                } else {
                    window.location.assign(destination.href);
                }
            } else {
                setJoinError("This shared board is unavailable.");
            }
        } catch {
            setJoinError("Could not connect to the board. Try again.");
        } finally {
            setJoining(false);
        }
    }

    function handleStart(point: objectPoint) {
        // Begin a selection transform or a new drawing.
        if (!editable || textEdit) {
            return;
        }
        if (activeTool === textTool) {
            textOrigin.current = point;
            return;
        }
        if (!activeTool.tool) {
            const hit = findElement(staticElements, selected, point);
            setSelectedId(hit?.id ?? null);
            if (hit) {
                transform.current = beginTransform(hit, point, hit === selected);
                setPreview(hit);
            }
            return;
        }
        drawing.current = activeTool.tool.start(point, style);
        setPreview(drawing.current.preview);
    }

    function handleMove(point: objectPoint) {
        // Update the preview as the pointer moves.
        if (transform.current) {
            setPreview(transform.current(point));
        } else if (drawing.current) {
            setPreview(drawing.current.update(point));
        }
    }

    async function handleFinish(point: objectPoint) {
        // Commit the finished transform or drawing.
        if (!editable) {
            clearGesture();
            return;
        }
        if (textOrigin.current) {
            const element = createTextBox(textOrigin.current, style);
            clearGesture();
            await openTextBox(element, true);
            return;
        }
        if (transform.current) {
            const element = transform.current(point);
            clearGesture();
            if (shared.board) {
                await shared.commit({ action: "update", element });
            } else {
                setLocalElements((previous) => replaceElement(previous, element));
            }
            return;
        }
        if (!drawing.current) {
            return;
        }
        const element = drawing.current.finish(point);
        clearGesture();
        if (!element) {
            return;
        }
        if (shared.board) {
            if (await shared.commit({ action: "add", element })) {
                setAddedIds((previous) => [...previous, element.id]);
            }
        } else {
            setLocalElements((previous) => [...previous, element]);
        }
    }

    return (
        <main className="fixed inset-0 isolate bg-white">
            <div className="absolute left-3 right-3 top-14 z-10 w-fit max-w-[calc(100%-1.5rem)] rounded-lg border border-gray-200 bg-white p-2 text-gray-900 shadow-sm sm:right-40 sm:top-3 sm:max-w-[calc(100%-11rem)]">
                <ToolSelector
                    activeTool={activeTool}
                    style={style}
                    canUndo={editable && undoId !== undefined && preview === null && !textEdit}
                    zoomPercent={zoomPercent}
                    onZoomChange={handleZoomChange}
                    onToolChange={handleToolChange}
                    onStyleChange={setStyle}
                    onUndo={handleUndo}
                />
                {shared.board && (
                    <span className="mt-2 block text-sm" role="status">
                        {shared.connected ? "Live" : shared.error ? "Disconnected" : "Connecting…"}
                    </span>
                )}
                {shared.error && <p role="alert" className="mt-2 text-sm text-red-700">{shared.error}</p>}
                {textError && <p role="alert" className="mt-2 text-sm text-red-700">{textError}</p>}
            </div>
            <div className="absolute right-3 top-3 z-10 flex gap-2 text-gray-900">
                <button className="rounded border bg-white px-3 py-1" type="button" onClick={handleJoin}>Join</button>
                <button className="rounded border bg-white px-3 py-1" type="button" onClick={handleShare} disabled={shared.busy || !!textEdit}>Share</button>
            </div>
            <dialog ref={dialog} aria-labelledby="board-dialog-title" className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-lg border bg-white p-5 text-gray-900 shadow-xl backdrop:bg-gray-900/50">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 id="board-dialog-title" className="text-lg font-semibold">
                        {dialogMode === "share" ? "Share whiteboard" : "Join a whiteboard"}
                    </h2>
                    <button className="rounded border px-3 py-1" type="button" onClick={closeDialog}>Close</button>
                </div>
                {dialogMode === "share" ? (
                    shared.board ? (
                        <ShareBoardLink link={shared.board.link} message={copyMessage} onCopy={handleCopy} />
                    ) : (
                        <p role={shared.error ? "alert" : "status"}>{shared.error || "Creating board link…"}</p>
                    )
                ) : (
                    <form onSubmit={submitJoin}>
                        <label className="block">
                            Board URL
                            <input className="mt-1 w-full rounded border px-2 py-1" type="url" name="link" required />
                        </label>
                        {joinError && <p role="alert" className="mt-2 text-sm text-red-700">{joinError}</p>}
                        <button className="mt-3 rounded border px-3 py-1" type="submit" disabled={joining}>
                            {joining ? "Connecting…" : "Join board"}
                        </button>
                    </form>
                )}
            </dialog>
            <div
                className="absolute inset-0 overflow-hidden"
                style={{
                    backgroundImage: "linear-gradient(to right, #0f172a14 1px, transparent 1px), linear-gradient(to bottom, #0f172a14 1px, transparent 1px)",
                    backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
                }}
            >
                <StaticCanvas elements={staticElements} zoom={zoom} />
                <NewElementCanvas element={preview ?? selected} selected={selected !== null} zoom={zoom} />
                <InteractiveCanvas
                    cursor={activeTool === pointerTool ? "default" : "crosshair"}
                    zoom={zoom}
                    onStart={handleStart}
                    onMove={handleMove}
                    onFinish={handleFinish}
                    onCancel={clearGesture}
                />
                {elements.map(renderTextBox)}
            </div>
        </main>
    );
}
