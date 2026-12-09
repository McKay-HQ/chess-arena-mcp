import { useEffect, useRef } from "react";
import { numberedMoves } from "../game/moves";

export function MoveList({ history, fen }: { history: string[]; fen: string }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [history.length]);

  return (
    <ol className="moves" ref={list}>
      {numberedMoves(history, fen).map(({ number, white, black }) => (
        <li key={number}>
          <span className="number">{number}.</span> {white} {black}
        </li>
      ))}
    </ol>
  );
}
