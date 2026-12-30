// חוקי המשחק. אין כאן שום דבר שקשור למסך, ולכן אפשר לבדוק אותם גם ב-Node.
// הלוח הוא מערך של 64 משבצות: b/w חייל, B/W מלך, "" ריק. משבצת 0 היא A1, משבצת 63 היא H8.
const Rules = (() => {
  const DIAGONALS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const QUIET_LIMIT = 60; // כל כך הרבה תורות של מלכים בלי אכילה הם תיקו

  const color = piece => piece.toLowerCase();
  const isKing = piece => piece === 'B' || piece === 'W';
  const other = turn => (turn === 'b' ? 'w' : 'b');
  const name = square => 'ABCDEFGH'[square % 8] + (Math.floor(square / 8) + 1);

  function newGame() {
    const board = Array(64).fill('');
    for (let i = 0; i < 64; i++) {
      const row = Math.floor(i / 8);
      if ((row + i) % 2 === 1) board[i] = row < 3 ? 'b' : row > 4 ? 'w' : '';
    }
    // chain: המשבצת של הכלי שחייב להמשיך לאכול בתור נוסף
    return { board, turn: 'b', chain: null, quiet: 0 };
  }

  // המהלכים של כלי אחד. backwards: חייל אוכל אחורה רק בתור נוסף.
  function pieceMoves(board, from, backwards) {
    const piece = board[from];
    const row = Math.floor(from / 8), col = from % 8;
    const forward = color(piece) === 'b' ? 1 : -1;
    const moves = [];
    for (const [dr, dc] of DIAGONALS) {
      const reach = isKing(piece) ? 7 : 1;
      if (!isKing(piece) && dr !== forward && !backwards) continue;
      for (let d = 1; d <= reach; d++) {
        const r = row + dr * d, c = col + dc * d;
        if (r < 0 || r > 7 || c < 0 || c > 7) break;
        const square = r * 8 + c;
        if (!board[square]) {
          if (isKing(piece) || dr === forward) moves.push({ from, to: square, captured: null });
          continue;
        }
        const r2 = r + dr, c2 = c + dc;
        const inside = r2 >= 0 && r2 <= 7 && c2 >= 0 && c2 <= 7;
        if (color(board[square]) !== color(piece) && inside && !board[r2 * 8 + c2])
          moves.push({ from, to: r2 * 8 + c2, captured: square });
        break;
      }
    }
    return moves;
  }

  const captures = (board, from, backwards) => pieceMoves(board, from, backwards).filter(m => m.captured !== null);

  function legalMoves(state) {
    if (state.chain !== null) return captures(state.board, state.chain, true);
    return state.board.flatMap((piece, i) => (piece && color(piece) === state.turn ? pieceMoves(state.board, i, false) : []));
  }

  // הכלי שיישרף אם השחקן לא יאכל עכשיו, או null
  function burnable(state) {
    const i = state.board.findIndex((piece, at) => piece && color(piece) === state.turn && captures(state.board, at, false).length);
    return i < 0 ? null : i;
  }

  // מחזיר מצב חדש ולא משנה את הקיים. המהלך חייב להיות אחד מ-legalMoves.
  function play(state, move) {
    const board = state.board.slice();
    const piece = board[move.from];
    const burned = move.captured === null ? burnable(state) : null;
    if (burned !== null) board[burned] = '';
    let promoted = false, again = false;
    if (burned !== move.from) {
      board[move.from] = '';
      if (move.captured !== null) board[move.captured] = '';
      const row = Math.floor(move.to / 8);
      promoted = !isKing(piece) && row === (state.turn === 'b' ? 7 : 0);
      board[move.to] = promoted ? piece.toUpperCase() : piece;
      again = move.captured !== null && captures(board, move.to, true).length > 0;
    }
    const quiet = isKing(piece) && move.captured === null && burned === null ? state.quiet + 1 : 0;
    return {
      state: { board, turn: again ? state.turn : other(state.turn), chain: again ? move.to : null, quiet },
      burned, promoted, again,
    };
  }

  const count = (state, side) => state.board.filter(piece => piece && color(piece) === side).length;

  // "b" או "w" לניצחון, "draw" לתיקו, null אם ממשיכים
  function result(state) {
    if (!count(state, 'b')) return 'w';
    if (!count(state, 'w')) return 'b';
    return state.quiet >= QUIET_LIMIT || !legalMoves(state).length ? 'draw' : null;
  }

  return { newGame, legalMoves, burnable, play, result, count, color, isKing, name };
})();

if (typeof module !== 'undefined') module.exports = Rules;
