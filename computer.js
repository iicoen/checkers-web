// שחקן המחשב: בודק את המהלכים כמה צעדים קדימה ובוחר את הטוב ביותר (מינימקס עם גיזום אלפא-ביתא).
const Computer = (() => {
  const R = typeof module !== 'undefined' ? require('./rules.js') : Rules;
  const WIN = 100000;

  function score(state, me) {
    let sum = 0;
    state.board.forEach((piece, i) => {
      if (!piece) return;
      const black = R.color(piece) === 'b';
      const row = Math.floor(i / 8);
      const value = R.isKing(piece) ? 300 : 100 + 3 * (black ? row : 7 - row);
      sum += black ? value : -value;
    });
    return me === 'b' ? sum : -sum;
  }

  function search(state, depth, alpha, beta, me) {
    const end = R.result(state);
    if (end === 'draw') return 0;
    if (end) return end === me ? WIN + depth : -WIN - depth;
    if (depth <= 0) return score(state, me);
    const mine = state.turn === me; // בתור נוסף אותו שחקן ממשיך
    let best = mine ? -Infinity : Infinity;
    for (const move of R.legalMoves(state)) {
      const value = search(R.play(state, move).state, depth - 1, alpha, beta, me);
      if (mine) alpha = Math.max(alpha, best = Math.max(best, value));
      else beta = Math.min(beta, best = Math.min(best, value));
      if (alpha >= beta) break;
    }
    return best;
  }

  function choose(state, depth, random = Math.random) {
    const moves = R.legalMoves(state)
      .map(move => ({ move, order: random() }))
      .sort((a, b) => a.order - b.order); // סדר אקראי, כדי שהמשחקים לא יחזרו על עצמם
    let best = null, bestValue = -Infinity;
    for (const { move } of moves) {
      const value = search(R.play(state, move).state, depth - 1, bestValue, Infinity, state.turn);
      if (!best || value > bestValue) [best, bestValue] = [move, value];
    }
    return best;
  }

  return { choose };
})();

if (typeof module !== 'undefined') module.exports = Computer;
