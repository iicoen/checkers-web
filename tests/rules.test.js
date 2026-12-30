// הרצה: node --test
const test = require('node:test');
const assert = require('node:assert');
const Rules = require('../rules.js');
const Computer = require('../computer.js');

const at = name => (name.charCodeAt(1) - 49) * 8 + name.charCodeAt(0) - 65;
function position(turn, pieces) {
  const state = { ...Rules.newGame(), board: Array(64).fill(''), turn };
  for (const [square, piece] of Object.entries(pieces)) state.board[at(square)] = piece;
  return state;
}
const find = (state, text) => Rules.legalMoves(state).find(m => Rules.name(m.from) + Rules.name(m.to) === text);

test('opening position', () => {
  const game = Rules.newGame();
  assert.equal(Rules.legalMoves(game).length, 7);
  assert.equal(Rules.count(game, 'b'), 12);
  assert.equal(Rules.count(game, 'w'), 12);
  assert.ok(find(game, 'B3C4') && !find(game, 'A6B5'));
});

test('double capture, the second one backwards', () => {
  let game = position('b', { B3: 'b', C4: 'w', E4: 'w' });
  const first = Rules.play(game, find(game, 'B3D5'));
  assert.ok(first.again);
  game = Rules.play(first.state, find(first.state, 'D5F3')).state;
  assert.equal(Rules.result(game), 'b');
});

test('skipping a capture burns the piece, also when it reaches the last row', () => {
  let game = position('b', { B3: 'b', C4: 'w' });
  assert.equal(Rules.result(Rules.play(game, find(game, 'B3A4')).state), 'w');
  game = position('b', { D7: 'B', E6: 'w' });
  assert.equal(Rules.result(Rules.play(game, find(game, 'D7C8')).state), 'w');
});

test('soldier becomes a king', () => {
  const game = position('b', { B7: 'b', H8: 'w' });
  assert.equal(Rules.play(game, find(game, 'B7A8')).state.board[at('A8')], 'B');
});

test('no move, or too many king moves, is a draw', () => {
  assert.equal(Rules.result(position('b', { A3: 'b', B4: 'w', C5: 'w' })), 'draw');
  assert.equal(Rules.result({ ...position('b', { A1: 'B', H2: 'W' }), quiet: 60 }), 'draw');
});

test('computer beats a random player', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let wins = 0;
  for (let n = 0; n < 10; n++) {
    let game = Rules.newGame();
    while (!Rules.result(game)) {
      const moves = Rules.legalMoves(game);
      game = Rules.play(game, game.turn === 'b' ? Computer.choose(game, 4, random) : moves[Math.floor(random() * moves.length)]).state;
    }
    if (Rules.result(game) === 'b') wins++;
  }
  assert.ok(wins >= 8, `won ${wins} of 10`);
});
