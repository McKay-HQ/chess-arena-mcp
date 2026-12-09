import { useRef, useState } from "react";

/** Show the finished game's PGN with a copy button. Falls back to selecting the text if clipboard access is blocked. */
export function PgnExport({ pgn }: { pgn: string }) {
  const text = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(pgn);
      setStatus("copied");
    } catch {
      text.current?.select();
      setStatus(document.execCommand("copy") ? "copied" : "selected: press Ctrl+C to copy");
    }
  }

  return (
    <div className="export">
      <textarea ref={text} value={pgn} readOnly />
      <div className="actions">
        <button onClick={copy}>Copy PGN</button>
        <span>{status}</span>
      </div>
    </div>
  );
}
