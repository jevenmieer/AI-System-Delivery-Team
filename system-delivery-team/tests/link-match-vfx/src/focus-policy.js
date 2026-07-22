export function boardFocusTarget(board, preferred) {
  if (!preferred) return null;
  const sameRow = [];
  const rowMajor = [];
  for (let row = 1; row <= board.length; row++) for (let col = 1; col <= board[row - 1].length; col++) {
    if (!board[row - 1][col - 1]) continue;
    const cell = {row, col};
    rowMajor.push(cell);
    if (row === preferred.row) sameRow.push(cell);
  }
  if (sameRow.length) return sameRow.sort((a,b) => Math.abs(a.col-preferred.col)-Math.abs(b.col-preferred.col) || a.col-b.col)[0];
  const preferredIndex = (preferred.row - 1) * (board[0]?.length || 0) + preferred.col;
  return rowMajor.find((cell) => (cell.row - 1) * board[0].length + cell.col >= preferredIndex) || rowMajor.at(-1) || null;
}

export function focusAfterBoardRender(board, preferred, pairRemoved = false) {
  if (!preferred) return null;
  if (!pairRemoved && board[preferred.row - 1]?.[preferred.col - 1]) return preferred;
  return boardFocusTarget(board, preferred) || boardFocusTarget(board, {row: 1, col: 1});
}
