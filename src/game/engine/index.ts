export * from "./types";
export {
  newGame,
  trySwap,
  dealBoard,
  reshuffle,
  plantBomb,
  strikeTiles,
  convertTiles,
  randomCells,
  roll,
  type Aftermath,
  type GameState,
  type MoveResult,
} from "./engine";
export { findMatches, findValidMoves, swapMakesMatch } from "./match";
export { isAdjacent, swapTiles } from "./board";
