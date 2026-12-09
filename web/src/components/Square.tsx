import { Piece } from "./Piece";

interface SquareProps {
  piece: string | null;
  dark: boolean;
  selected: boolean;
  target: boolean;
  /** Knights on the right half face right, so each faces away from its king at the start. */
  mirrored: boolean;
  onClick: () => void;
}

export function Square({ piece, dark, selected, target, mirrored, onClick }: SquareProps) {
  const classes = ["square", dark ? "dark" : "light", selected && "selected", target && "target"].filter(Boolean).join(" ");
  return (
    <div className={classes} onClick={onClick}>
      {piece && <Piece piece={piece} mirrored={mirrored && piece.toLowerCase() === "n"} />}
    </div>
  );
}
