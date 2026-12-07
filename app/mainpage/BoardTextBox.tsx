import type { FocusEvent, KeyboardEvent } from "react";
import { MAX_BOARD_TEXT_LENGTH } from "../types/sharedBoard";
import type { TextDrawElement } from "../types/types";

interface BoardTextBoxProps {
    element: TextDrawElement;
    zoom: number;
    editing: boolean;
    canEdit: boolean;
    onEdit(element: TextDrawElement): void;
    onFinish(text: string): void;
}

export default function BoardTextBox(props: BoardTextBoxProps) {
    const { element, zoom, editing, canEdit, onEdit, onFinish } = props;
    const style = {
        left: element.x * zoom,
        top: element.y * zoom,
        width: element.width * zoom,
        height: element.height * zoom,
        fontSize: 16 * zoom,
        padding: 6 * zoom,
        color: element.strokeColor,
    };
    const className = "absolute rounded border border-gray-400 bg-white text-left leading-tight";

    function finishOnBlur(event: FocusEvent<HTMLTextAreaElement>) {
        onFinish(event.currentTarget.value);
    }

    function finishOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.blur();
        }
    }

    function editText() {
        onEdit(element);
    }

    if (editing) {
        return (
            <textarea
                aria-label="Edit text box"
                autoFocus
                className={className + " resize-none"}
                defaultValue={element.text}
                maxLength={MAX_BOARD_TEXT_LENGTH}
                onBlur={finishOnBlur}
                onKeyDown={finishOnEnter}
                style={style}
            />
        );
    }

    return (
        <button
            aria-label={element.locked ? "Text box being edited by another user" : "Edit text box: " + element.text}
            className={className + " overflow-hidden whitespace-pre-wrap break-words" +
                (canEdit ? "" : " pointer-events-none")}
            disabled={!canEdit || element.locked}
            onClick={editText}
            style={style}
            type="button"
        >
            {element.locked && <span className="block text-xs text-gray-600">Editing…</span>}
            {element.text}
        </button>
    );
}
