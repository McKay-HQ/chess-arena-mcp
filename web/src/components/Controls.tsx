import { useState } from "react";
import type { App } from "@modelcontextprotocol/ext-apps";

const MODE_LABELS: Record<string, string> = { pip: "Keep board in view", fullscreen: "Fullscreen", inline: "Back to chat" };

interface ControlsProps {
  app: App;
  onFlip: () => void;
}

/** Flip the board, and switch among the display modes the host offers. */
export function Controls({ app, onFlip }: ControlsProps) {
  const context = app.getHostContext();
  const available = context?.availableDisplayModes ?? [];
  const [mode, setMode] = useState<string>(context?.displayMode ?? "inline");

  async function requestMode(next: "inline" | "fullscreen" | "pip") {
    const result = await app.requestDisplayMode({ mode: next });
    setMode(result.mode);
  }

  return (
    <div className="actions">
      <button onClick={onFlip}>Flip board</button>
      {available
        .filter((next) => next !== mode && MODE_LABELS[next])
        .map((next) => (
          <button key={next} onClick={() => requestMode(next)}>
            {MODE_LABELS[next]}
          </button>
        ))}
    </div>
  );
}
