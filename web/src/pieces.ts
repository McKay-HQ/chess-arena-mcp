import bB from "./assets/pieces/bB.svg?raw";
import bK from "./assets/pieces/bK.svg?raw";
import bN from "./assets/pieces/bN.svg?raw";
import bP from "./assets/pieces/bP.svg?raw";
import bQ from "./assets/pieces/bQ.svg?raw";
import bR from "./assets/pieces/bR.svg?raw";
import wB from "./assets/pieces/wB.svg?raw";
import wK from "./assets/pieces/wK.svg?raw";
import wN from "./assets/pieces/wN.svg?raw";
import wP from "./assets/pieces/wP.svg?raw";
import wQ from "./assets/pieces/wQ.svg?raw";
import wR from "./assets/pieces/wR.svg?raw";

/** SVG markup for each piece, keyed by its FEN letter: uppercase is White, lowercase is Black. */
export const PIECE_SVGS: Record<string, string> = {
  K: wK, Q: wQ, R: wR, B: wB, N: wN, P: wP,
  k: bK, q: bQ, r: bR, b: bB, n: bN, p: bP,
};
