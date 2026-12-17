export * from "./types";
export {
  newGame,
  trySwap,
  dealBoard,
  reshuffle,
  plantBomb,
  type GameState,
  type MoveResult,
} from "./engine";
export { findMatches, findValidMoves, swapMakesMatch } from "./match";
export { isAdjacent, swapTiles } from "./board";
