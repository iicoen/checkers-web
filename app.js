// המסך: מצייר את המצב, מקבל לחיצות והקלדות, ומפעיל את המחשב בתורו.
{
  const $ = id => document.getElementById(id);
  const SAVE = 'checkers-web';
  const CROWN = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 18V5l6 6 4-9 4 9 6-6v13z"/></svg>';
  const TERMINAL = { b: '⛔', w: '⚪', B: '❌', W: '⚽', '': '⛆' }; // אותם סימנים כמו בגרסת ה-Java
  const SIDE = { b: 'השחור', w: 'הלבן' };
  const STOP = ['STOP', 'PAUSE', 'REST', 'עצור', 'עצירה', 'הפסקה'];

  let past = [];      // כל המצבים הקודמים, לביטול מהלך
  let now;            // { state, moves, last, burned, note }
  let picked = null;  // המשבצת שנבחרה
  let timer = 0;

  const start = () => ({ state: Rules.newGame(), moves: [], last: null, burned: null, note: '' });
  const human = side => $('mode').value === 'two' || $('mode').value === side;
  const waiting = () => !Rules.result(now.state) && !human(now.state.turn);

  function save() {
    try {
      localStorage.setItem(SAVE, JSON.stringify({ past, now, mode: $('mode').value, level: $('level').value }));
    } catch { /* בלי שמירה המשחק עדיין עובד */ }
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE));
      if (saved?.now?.state?.board?.length !== 64) return false;
      $('mode').value = saved.mode;
      $('level').value = saved.level;
      ({ past, now } = saved);
      return true;
    } catch {
      return false;
    }
  }

  function headline() {
    const end = Rules.result(now.state);
    if (end === 'draw') return 'המשחק הסתיים בתיקו';
    if (end) return `${SIDE[end]} ניצח!`;
    if (waiting()) return 'המחשב חושב...';
    return `תור ${SIDE[now.state.turn]}`;
  }

  function draw() {
    const { state, last, burned } = now;
    const flip = $('mode').value === 'b'; // הכלים של השחקן תמיד למטה
    const legal = waiting() || Rules.result(state) ? [] : Rules.legalMoves(state);
    const targets = legal.filter(m => m.from === picked).map(m => m.to);
    const starts = new Set(legal.map(m => m.from));
    const order = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const letters = '<span></span>' + order.map(c => `<span>${'ABCDEFGH'[c]}</span>`).join('') + '<span></span>';
    const focused = document.activeElement?.dataset?.square;

    $('board').innerHTML = letters + order.map(r => `<span>${r + 1}</span>` + order.map(c => {
      const i = r * 8 + c, piece = state.board[i];
      const classes = ['cell', (r + c) % 2 && 'dark', last?.includes(i) && 'last', i === picked && 'picked',
        targets.includes(i) && 'to', starts.has(i) && 'mine', i === burned && !piece && !targets.includes(i) && 'burned'];
      const what = piece ? `${Rules.isKing(piece) ? 'מלך' : 'חייל'} ${Rules.color(piece) === 'b' ? 'שחור' : 'לבן'}` : 'ריק';
      const label = `${Rules.name(i)} ${what}${targets.includes(i) ? ', אפשר לזוז לכאן' : ''}`;
      return `<button class="${classes.filter(Boolean).join(' ')}" data-square="${i}" aria-label="${label}" ${(r + c) % 2 ? '' : 'tabindex="-1"'}>`
        + (piece ? `<i class="disc ${Rules.color(piece)}">${Rules.isKing(piece) ? CROWN : ''}</i>` : '') + '</button>';
    }).join('') + `<span>${r + 1}</span>`).join('') + letters;
    if (focused) $('board').querySelector(`[data-square="${focused}"]`).focus();

    $('screen').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(r =>
      state.board.slice(r * 8, r * 8 + 8).map(p => `<span>${TERMINAL[p]}</span>`).join('') + `<span>${r + 1}</span>`).join('')
      + [...'ABCDEFGH@'].map(c => `<span>${c}</span>`).join('');

    $('status').textContent = [now.note, headline()].filter(Boolean).join(' · ');
    $('count-b').textContent = Rules.count(state, 'b');
    $('count-w').textContent = Rules.count(state, 'w');
    $('moves').innerHTML = now.moves.map(m => `<li>${m}</li>`).join('') || '<li>–</li>';
    $('undo').disabled = !past.length;
    $('level').disabled = $('mode').value === 'two';
  }

  function slide([from, to]) {
    const cell = i => $('board').querySelector(`[data-square="${i}"]`);
    const disc = cell(to).querySelector('.disc');
    if (!disc || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = cell(from).getBoundingClientRect(), b = cell(to).getBoundingClientRect();
    disc.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }

  function print(text) {
    const p = document.createElement('p');
    p.textContent = text;
    $('log').append(p);
    $('log').scrollTop = $('log').scrollHeight;
  }

  function play(move) {
    const mover = now.state.turn;
    const { state, burned, promoted, again } = Rules.play(now.state, move);
    const note = burned !== null ? `נשרף כלי ${mover === 'b' ? 'שחור' : 'לבן'} ב-${Rules.name(burned)}`
      : again ? 'תור נוסף' : promoted ? 'יש מלך חדש' : '';
    const text = Rules.name(move.from) + Rules.name(move.to);
    past.push(now);
    now = { state, moves: [...now.moves, text], last: [move.from, move.to], burned, note };
    picked = again && human(mover) ? move.to : null;
    print(`${SIDE[mover]}: ${text}${note ? ` (${note})` : ''}`);
    refresh();
    slide(now.last);
    if (Rules.result(state)) print(headline());
  }

  function refresh() {
    clearTimeout(timer);
    draw();
    save();
    if (waiting()) timer = setTimeout(() => play(Computer.choose(now.state, +$('level').value)), 550);
  }

  function newGame() {
    past = [];
    now = start();
    picked = null;
    $('log').textContent = '';
    print('הקלד מהלך: משבצת המוצא ומשבצת היעד. STOP מדפיס את כל המהלכים.');
    refresh();
  }

  $('board').addEventListener('click', e => {
    const cell = e.target.closest('.cell');
    if (!cell || waiting() || Rules.result(now.state)) return;
    const i = +cell.dataset.square;
    const legal = Rules.legalMoves(now.state);
    const move = legal.find(m => m.from === picked && m.to === i);
    if (move) return play(move);
    if (now.state.chain !== null) picked = now.state.chain; // בתור נוסף ממשיכים עם אותו כלי
    else picked = i !== picked && legal.some(m => m.from === i) ? i : null;
    draw();
  });

  $('typed').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('line').value.trim().toUpperCase();
    $('line').value = '';
    if (!text) return;
    if (STOP.includes(text)) return print(`[${now.moves.join(', ')}]`);
    if (Rules.result(now.state)) return print('המשחק הסתיים. אפשר להתחיל משחק חדש.');
    if (waiting()) return print('לא תורך עכשיו !');
    const squares = text.match(/^([A-H][1-8])\s*([A-H][1-8])$/);
    if (!squares) return print('המהלך צריך להיות כמו B3C4');
    const move = Rules.legalMoves(now.state).find(m => Rules.name(m.from) === squares[1] && Rules.name(m.to) === squares[2]);
    if (move) play(move);
    else print(now.state.chain === null ? 'מהלך לא תקין !' : 'בתור נוסף חייבים לאכול עם אותו כלי !');
  });

  $('undo').addEventListener('click', () => {
    do now = past.pop(); while (past.length && !human(now.state.turn)); // נגד המחשב חוזרים עד התור שלי
    picked = now.state.chain;
    print('המהלך בוטל');
    refresh();
  });

  $('view').addEventListener('click', () => {
    const terminal = $('terminal').hidden;
    $('terminal').hidden = !terminal;
    $('board').hidden = terminal;
    $('view').setAttribute('aria-pressed', terminal);
    $('view').textContent = terminal ? 'מצב לוח' : 'מצב טרמינל';
    if (terminal) $('line').focus();
  });

  $('new').addEventListener('click', newGame);
  $('mode').addEventListener('change', newGame);
  $('level').addEventListener('change', save);

  if (load()) {
    picked = now.state.chain;
    refresh();
  } else newGame();
}
