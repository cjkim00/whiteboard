interface ShareBoardLinkProps {
    link: string;
    message: string;
    onCopy(): void;
}

export async function copyBoardLink(link: string, clipboard: Pick<Clipboard, "writeText"> | undefined) {
    try {
        if (!clipboard) {
            throw new Error("Clipboard unavailable");
        }
        await clipboard.writeText(link);
        return "Link copied.";
    } catch {
        return "Could not copy. Select the URL to copy it manually.";
    }
}

export default function ShareBoardLink(props: ShareBoardLinkProps) {
    const { link, message, onCopy } = props;
    return (
        <div>
            <label htmlFor="share-board-url">Board URL</label>
            <div className="mt-1 flex gap-2">
                <input id="share-board-url" className="min-w-0 flex-1 rounded border px-2 py-1" value={link} readOnly />
                <button className="rounded border px-3 py-1" type="button" onClick={onCopy}>Copy</button>
            </div>
            <p className="mt-2 text-sm" role="status">{message}</p>
        </div>
    );
}
