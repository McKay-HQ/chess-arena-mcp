import { materialFor } from "../game/material";
import type { Side } from "../game/types";
import { Piece } from "./Piece";

interface MaterialRowProps {
  fen: string;
  side: Side;
}

/** The opponent's pieces this side is up, drawn as if captured, and its point lead. */
export function MaterialRow({ fen, side }: MaterialRowProps) {
  const { extra, lead } = materialFor(fen, side);
  return (
    <div className="material">
      {extra.map((type, index) => (
        <Piece key={index} piece={side === "white" ? type : type.toUpperCase()} />
      ))}
      {lead > 0 && <span className="lead">+{lead}</span>}
    </div>
  );
}
