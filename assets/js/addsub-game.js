/* "Beat the Bot" for the "I Lost to a Children's Card Game" post.
   Mounts into #addsub-game. Arrange every card, pick operators, get closest to the target.
   The bot runs simulated annealing. Score lives in memory only: a reload starts a new match. */
(function () {
  var SYM = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^', '%': '%' };
  var OP_SETS = [['+', '-'], ['+', '-', '*', '/'], ['+', '-', '*', '/', '^', '%']];
  var LIMIT = 1e12; // ponytail: values past this count as invalid, so ^ towers can't hit Infinity

  // ---------- engine: pure functions ----------
  function apply(a, op, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') return b === 0 ? NaN : a / b;
    if (op === '%') return b === 0 ? NaN : a % b;
    return Math.pow(a, b);
  }

  // nums in play order, ops between them (ops[j] sits between nums[j] and nums[j + 1]).
  // ^ binds tightest (right to left), then × ÷ % (left to right), then + − (left to right). No brackets.
  // Single pass, no allocation: it runs ~100k times per bot search.
  function evaluate(nums, ops) {
    var n = nums.length, i = 0, total = 0, sign = 1, end;
    function power(s) { // value of the ^ chain starting at nums[s]; sets end to the index after it
      var j = s;
      while (j < n - 1 && ops[j] === '^') j++;
      var r = nums[j];
      for (var m = j - 1; m >= s; m--) r = Math.pow(nums[m], r);
      end = j + 1;
      return r;
    }
    while (i < n) {
      var term = power(i); i = end;
      while (i < n && (ops[i - 1] === '*' || ops[i - 1] === '/' || ops[i - 1] === '%')) {
        var op = ops[i - 1], f = power(i); i = end;
        term = apply(term, op, f);
      }
      if (!isFinite(term) || Math.abs(term) > LIMIT) return NaN;
      total += sign * term;
      if (i < n) sign = ops[i - 1] === '-' ? -1 : 1;
    }
    if (!isFinite(total) || Math.abs(total) > LIMIT) return NaN;
    return Math.round(total * 1e9) / 1e9;
  }

  // "any": closest to any one target. "all": sum of the gaps to every target.
  function score(value, targets, mode) {
    if (isNaN(value)) return Infinity;
    var min = Infinity, sum = 0;
    for (var i = 0; i < targets.length; i++) {
      var g = Math.round(Math.abs(value - targets[i]) * 1e9) / 1e9;
      sum += g; if (g < min) min = g;
    }
    return mode === 'all' ? sum : min;
  }

  function shuffle(a, rnd) { // Fisher-Yates: every order equally likely
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // Simulated annealing over (card order, operators). A move swaps two cards or changes one operator.
  // Worse moves are accepted with probability e^(-worse/T); T cools geometrically. Keeps the best ever seen.
  function anneal(nums, opSet, targets, mode, iters, restarts, rnd) {
    rnd = rnd || Math.random;
    var n = nums.length, best = null, buf = new Array(n), perm, ops, cur;
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function cost(p, o) { for (var i = 0; i < n; i++) buf[i] = nums[p[i]]; return score(evaluate(buf, o), targets, mode); }
    var t0 = 0;
    for (var t = 0; t < targets.length; t++) t0 += Math.abs(targets[t]);
    t0 = Math.max(1, t0 / targets.length);
    for (var r = 0; r < restarts; r++) {
      perm = shuffle(nums.map(function (_, i) { return i; }), rnd);
      ops = [];
      for (var i = 0; i < n - 1; i++) ops.push(pick(opSet));
      cur = cost(perm, ops);
      for (var k = 0; k < iters; k++) {
        if (best === null || cur < best.score) best = { perm: perm.slice(), ops: ops.slice(), score: cur };
        if (best.score === 0) return best;
        var T = t0 * Math.pow(1e-3, k / iters), p2 = perm.slice(), o2 = ops.slice();
        if (n > 1 && (opSet.length < 2 || rnd() < 0.5)) {
          var a = Math.floor(rnd() * n), b = Math.floor(rnd() * n), tmp = p2[a];
          p2[a] = p2[b]; p2[b] = tmp;
        } else if (n > 1) {
          o2[Math.floor(rnd() * (n - 1))] = pick(opSet);
        }
        var c2 = cost(p2, o2);
        if (c2 <= cur || (isFinite(c2) && rnd() < Math.exp(-(c2 - cur) / T))) { perm = p2; ops = o2; cur = c2; }
      }
    }
    if (cur < best.score) best = { perm: perm, ops: ops, score: cur };
    return best;
  }

  // The bot's move. msg: { cards, opSet (index into OP_SETS), targets, mode }.
  function solve(m) { return anneal(m.cards, OP_SETS[m.opSet], m.targets, m.mode, 3000 * m.cards.length, 4); }

  if (typeof module === 'object' && module.exports) {
    module.exports = { evaluate: evaluate, score: score, anneal: anneal, solve: solve, OP_SETS: OP_SETS };
  }

  // This same file doubles as the bot's Web Worker, so the search never blocks the page.
  if (typeof document === 'undefined') {
    if (typeof importScripts === 'function') {
      self.onmessage = function (e) { self.postMessage(solve(e.data)); };
    }
    return;
  }
  var SRC = document.currentScript && document.currentScript.src;
  var root = document.getElementById('addsub-game');
  if (!root) return;

  // ---------- dealing ----------
  var deck = [];
  function drawDigit() {
    if (!deck.length) deck = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], Math.random);
    return deck.pop();
  }
  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function randFloat(lo, hi) { return Math.round((lo + Math.random() * (hi - lo)) * 10) / 10; }
  var KINDS = {
    digits: { label: 'Digits 0–9', card: drawDigit, target: drawDigit },
    integers: { label: 'Integers 0–99', card: function () { return randInt(0, 99); }, target: function () { return randInt(0, 199); } },
    floats: { label: 'Floats', card: function () { return randFloat(0.1, 20); }, target: function () { return randFloat(0, 40); } }
  };

  // ---------- state ----------
  var cfg = { kind: 'digits', n: 3, opSet: 0, k: 1, mode: 'any' };
  var match = { you: 0, bot: 0, round: 0 };
  var round, timer;

  function fmt(x) { return isFinite(x) ? String(Number(x.toFixed(6))) : '—'; }
  function exprText(nums, ops) {
    return nums.map(function (x, i) { return (i ? ' ' + SYM[ops[i - 1]] + ' ' : '') + fmt(x); }).join('');
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(label, cls, onClick) {
    var b = el('button', { type: 'button', class: 'gs-demo__btn' + (cls ? ' ' + cls : '') }, label);
    b.addEventListener('click', onClick);
    return b;
  }
  function row(label) {
    var r = el('div', { class: 'gs-demo__row' });
    if (label) r.appendChild(el('span', { class: 'gs-demo__label' }, label));
    return r;
  }
  function choice(label, options, key) {
    var r = row(label);
    options.forEach(function (o) {
      var b = button(o[1], cfg[key] === o[0] ? 'is-active' : '', function () { cfg[key] = o[0]; newRound(); });
      b.setAttribute('aria-pressed', cfg[key] === o[0]);
      r.appendChild(b);
    });
    return r;
  }

  // ponytail: a fresh worker per round; terminating the old one also drops any stale search
  var worker = null;
  function search(msg, done) {
    if (worker) worker.terminate();
    worker = null;
    try { if (SRC) worker = new Worker(SRC); } catch (e) { SRC = null; }
    if (!worker) { timer = setTimeout(function () { done(solve(msg)); }, 0); return; } // no workers (file://, strict CSP): search on the page
    worker.onmessage = function (e) { done(e.data); };
    worker.onerror = function () { SRC = null; search(msg, done); };
    worker.postMessage(msg);
  }

  function newRound() {
    clearTimeout(timer);
    var kind = KINDS[cfg.kind], i;
    round = { cards: [], targets: [], placed: [], ops: [], bot: null, done: false };
    for (i = 0; i < cfg.n; i++) round.cards.push(kind.card());
    for (i = 0; i < cfg.k; i++) round.targets.push(kind.target());
    var snap = round, start = Date.now(), minWait = 700 + Math.random() * 800;
    search({ cards: snap.cards, opSet: cfg.opSet, targets: snap.targets, mode: cfg.mode }, function (best) {
      if (snap !== round) return;
      // ponytail: the wait is only so the yellow light is visible
      timer = setTimeout(function () {
        snap.bot = { nums: best.perm.map(function (j) { return snap.cards[j]; }), ops: best.ops, score: best.score };
        if (snap === round) render();
      }, Math.max(0, minWait - (Date.now() - start)));
    });
    render();
  }

  function place(i) { round.placed.push(i); if (round.placed.length > 1) round.ops.push('+'); render(); }
  function unplace(pos) {
    round.placed.splice(pos, 1);
    round.ops.splice(pos === 0 ? 0 : pos - 1, 1);
    render();
  }
  function cycle(pos) {
    var set = OP_SETS[cfg.opSet];
    round.ops[pos] = set[(set.indexOf(round.ops[pos]) + 1) % set.length];
    render();
  }

  function submit() {
    var mine = score(playerValue(), round.targets, cfg.mode), bot = round.bot.score;
    var eps = 1e-9;
    round.done = true;
    match.round += 1;
    if (Math.abs(mine - bot) < eps) { match.you++; match.bot++; round.result = 'Tie: a point each.'; }
    else if (mine < bot) { match.you++; round.result = 'You win the round.'; }
    else { match.bot++; round.result = 'The bot wins the round.'; }
    render();
  }

  function playerValue() {
    if (round.placed.length !== round.cards.length) return NaN;
    return evaluate(round.placed.map(function (i) { return round.cards[i]; }), round.ops);
  }

  // ---------- render ----------
  function render() {
    root.innerHTML = '';
    root.appendChild(el('p', { class: 'gs-demo__title' }, 'Beat the bot'));

    root.appendChild(choice('Cards', Object.keys(KINDS).map(function (k) { return [k, KINDS[k].label]; }), 'kind'));
    var nRow = row('How many');
    nRow.appendChild(button('−', 'gs-demo__btn--icon', function () { if (cfg.n > 3) { cfg.n--; newRound(); } }));
    nRow.appendChild(el('span', { class: 'gs-demo__count' }, String(cfg.n)));
    nRow.appendChild(button('+', 'gs-demo__btn--icon', function () { if (cfg.n < 8) { cfg.n++; newRound(); } }));
    root.appendChild(nRow);
    root.appendChild(choice('Operators', OP_SETS.map(function (s, i) {
      return [i, s.map(function (o) { return SYM[o]; }).join(' ')];
    }), 'opSet'));
    root.appendChild(choice('Targets', [[1, 'One target'], [3, 'Three targets']], 'k'));
    if (cfg.k > 1) root.appendChild(choice('Win by', [['any', 'Closest to any'], ['all', 'Closest to all (sum of gaps)']], 'mode'));

    var board = el('div', { class: 'addsub__board' });
    var head = row();
    head.appendChild(el('span', { class: 'addsub__score' }, 'You ' + match.you + ' : ' + match.bot + ' Bot'));
    head.appendChild(el('span', { class: 'gs-demo__stepper' }, 'Round ' + (match.round + (round.done ? 0 : 1))));
    var light = el('span', { class: 'addsub__light ' + (round.bot ? 'is-done' : 'is-thinking'), role: 'status', 'aria-live': 'polite' },
      round.bot ? 'Bot solved' : 'Bot thinking…');
    head.appendChild(light);
    head.appendChild(button('New match', '', function () { match = { you: 0, bot: 0, round: 0 }; newRound(); }));
    board.appendChild(head);

    var tRow = row('Target' + (round.targets.length > 1 ? 's' : ''));
    round.targets.forEach(function (t) { tRow.appendChild(el('span', { class: 'addsub__card addsub__card--target' }, fmt(t))); });
    board.appendChild(tRow);

    var hand = row('Your cards');
    round.cards.forEach(function (c, i) {
      var used = round.placed.indexOf(i) >= 0;
      var b = button(fmt(c), 'addsub__card', function () { place(i); });
      b.disabled = used || round.done;
      b.setAttribute('aria-label', 'Place card ' + fmt(c));
      hand.appendChild(b);
    });
    board.appendChild(hand);

    var expr = row('Expression');
    if (!round.placed.length) expr.appendChild(el('span', { class: 'gs-demo__stepper' }, 'Click your cards in the order you want them.'));
    round.placed.forEach(function (ci, pos) {
      if (pos) {
        var ob = button(SYM[round.ops[pos - 1]], 'gs-demo__btn--icon', function () { cycle(pos - 1); });
        ob.disabled = round.done || OP_SETS[cfg.opSet].length < 2;
        ob.setAttribute('aria-label', 'Operator ' + SYM[round.ops[pos - 1]] + ', click to change');
        expr.appendChild(ob);
      }
      var cb = button(fmt(round.cards[ci]), 'addsub__card is-placed', function () { unplace(pos); });
      cb.disabled = round.done;
      cb.setAttribute('aria-label', 'Remove card ' + fmt(round.cards[ci]));
      expr.appendChild(cb);
    });
    board.appendChild(expr);

    var v = playerValue(), full = round.placed.length === round.cards.length;
    var live = el('p', { class: 'addsub__live', 'aria-live': 'polite' });
    if (full) {
      live.textContent = isNaN(v)
        ? 'That expression is invalid (division by zero, or a number too big). Change an operator.'
        : '= ' + fmt(v) + '   ·   gap ' + fmt(score(v, round.targets, cfg.mode));
    } else {
      live.textContent = 'Place all ' + round.cards.length + ' cards. The first card is always positive.';
    }
    board.appendChild(live);

    var act = row();
    if (!round.done) {
      var sub = button('Submit', 'gs-demo__btn--primary', submit);
      sub.disabled = !full || isNaN(v) || !round.bot;
      act.appendChild(sub);
      act.appendChild(button('Clear', '', function () { round.placed = []; round.ops = []; render(); }));
      act.appendChild(button('Skip deal', '', newRound));
      if (full && !isNaN(v) && !round.bot) act.appendChild(el('span', { class: 'gs-demo__stepper' }, 'Waiting for the bot to finish…'));
    } else {
      act.appendChild(button('Next round', 'gs-demo__btn--primary', newRound));
    }
    board.appendChild(act);

    if (round.done) {
      var res = el('div', { class: 'addsub__result', 'aria-live': 'polite' });
      res.appendChild(el('p', {}, 'You: ' + exprText(round.placed.map(function (i) { return round.cards[i]; }), round.ops) +
        ' = ' + fmt(v) + ', gap ' + fmt(score(v, round.targets, cfg.mode))));
      var bv = evaluate(round.bot.nums, round.bot.ops);
      res.appendChild(el('p', {}, 'Bot: ' + exprText(round.bot.nums, round.bot.ops) + ' = ' + fmt(bv) + ', gap ' + fmt(round.bot.score)));
      res.appendChild(el('p', { class: 'addsub__verdict' }, round.result));
      board.appendChild(res);
    }
    root.appendChild(board);
  }

  newRound();
})();
