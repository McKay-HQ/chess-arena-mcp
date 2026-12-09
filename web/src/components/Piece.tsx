import { PIECE_SVGS } from "../pieces";

interface PieceProps {
  /** FEN letter: uppercase is White, lowercase is Black. */
  piece: string;
  mirrored?: boolean;
}

/** Render a bundled piece drawing. The SVG markup is a local build asset, not user input. */
export function Piece({ piece, mirrored = false }: PieceProps) {
  return <span className={mirrored ? "piece mirrored" : "piece"} dangerouslySetInnerHTML={{ __html: PIECE_SVGS[piece] }} />;
}
