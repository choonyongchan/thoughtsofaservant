/* "Beat the Bot" for the "I Lost to a Children's Card Game" post.
   Mounts into #addsub-game: a card table where you drag (or tap) your cards into slots, tap chips to
   change the signs, and try to get closer to the target than Robo. Robo runs simulated annealing.
   The "How Robo thinks" tab replays Robo's search. Score lives in memory only: a reload starts a new match. */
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
  // Optional trace/curve record the search for the "How Robo thinks" tab:
  //   trace: up to 24 events {t: start|restart|better|brave, perm, ops, score, heat, at}
  //   curve: ~60 samples per restart of [tries, current gap, best gap]
  function anneal(nums, opSet, targets, mode, iters, restarts, rnd, trace, curve) {
    rnd = rnd || Math.random;
    var n = nums.length, best = null, buf = new Array(n), perm, ops, cur, tried = 0, kept = 0;
    var every = Math.max(1, Math.floor(iters / 60));
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function cost(p, o) { tried++; for (var i = 0; i < n; i++) buf[i] = nums[p[i]]; return score(evaluate(buf, o), targets, mode); }
    function ev(t, p, o, s, k) {
      if (trace && trace.length < 24) trace.push({ t: t, perm: p.slice(), ops: o.slice(), score: s, heat: 1 - k / iters, at: tried });
    }
    function done() { best.tried = tried; best.kept = kept; return best; }
    var t0 = 0;
    for (var t = 0; t < targets.length; t++) t0 += Math.abs(targets[t]);
    t0 = Math.max(1, t0 / targets.length);
    for (var r = 0; r < restarts; r++) {
      perm = shuffle(nums.map(function (_, i) { return i; }), rnd);
      ops = [];
      for (var i = 0; i < n - 1; i++) ops.push(pick(opSet));
      cur = cost(perm, ops);
      ev(r ? 'restart' : 'start', perm, ops, cur, 0);
      var brave = 0;
      for (var k = 0; k < iters; k++) {
        if (best === null || cur < best.score) {
          if (k) ev('better', perm, ops, cur, k);
          best = { perm: perm.slice(), ops: ops.slice(), score: cur, at: tried };
        }
        if (curve && k % every === 0) curve.push([tried, cur, best.score]);
        if (best.score === 0) { if (curve) curve.push([tried, cur, 0]); return done(); }
        var T = t0 * Math.pow(1e-3, k / iters), p2 = perm.slice(), o2 = ops.slice();
        if (n > 1 && (opSet.length < 2 || rnd() < 0.5)) {
          var a = Math.floor(rnd() * n), b = Math.floor(rnd() * n), tmp = p2[a];
          p2[a] = p2[b]; p2[b] = tmp;
        } else if (n > 1) {
          o2[Math.floor(rnd() * (n - 1))] = pick(opSet);
        }
        var c2 = cost(p2, o2);
        if (c2 <= cur || (isFinite(c2) && rnd() < Math.exp(-(c2 - cur) / T))) {
          kept++;
          if (c2 > cur && brave < 2) { brave++; ev('brave', p2, o2, c2, k); }
          perm = p2; ops = o2; cur = c2;
        }
      }
    }
    if (cur < best.score) best = { perm: perm, ops: ops, score: cur, at: tried };
    if (curve) curve.push([tried, cur, best.score]);
    return done();
  }

  // The bot's move. msg: { cards, opSet (index into OP_SETS), targets, mode }.
  function solve(m) {
    var trace = [], curve = [];
    var best = anneal(m.cards, OP_SETS[m.opSet], m.targets, m.mode, 3000 * m.cards.length, 4, Math.random, trace, curve);
    best.trace = trace; best.curve = curve;
    return best;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { evaluate: evaluate, score: score, anneal: anneal, solve: solve, OP_SETS: OP_SETS };
  }

  // This same file doubles as the bot's Web Worker, so the search never blocks the page.
  if (typeof document === 'undefined') {
    if (typeof importScripts === 'function') {
      self.onmessage = function (e) { var t = Date.now(), b = solve(e.data); b.ms = Date.now() - t; self.postMessage(b); };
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
    digits: { label: '0 to 9', card: drawDigit, target: drawDigit },
    integers: { label: '0 to 99', card: function () { return randInt(0, 99); }, target: function () { return randInt(0, 199); } },
    floats: { label: 'Decimals', card: function () { return randFloat(0.1, 20); }, target: function () { return randFloat(0, 40); } }
  };
  var COLS = ['red', 'blue', 'green', 'yellow'];

  // ---------- state ----------
  var cfg = { kind: 'digits', n: 3, opSet: 0, k: 1, mode: 'any' };
  var match = { you: 0, bot: 0, round: 1 };
  var round, timer, tab = 'play', shown = 1, settingsOpen = false, drag = null, justDragged = false, ro = null;

  // ponytail: a fresh worker per round; terminating the old one also drops any stale search
  var worker = null;
  function search(msg, done) {
    if (worker) worker.terminate();
    worker = null;
    try { if (SRC) worker = new Worker(SRC); } catch (e) { SRC = null; }
    if (!worker) { // no workers (file://, strict CSP): search on the page
      timer = setTimeout(function () { var t = Date.now(), b = solve(msg); b.ms = Date.now() - t; done(b); }, 0);
      return;
    }
    worker.onmessage = function (e) { done(e.data); };
    worker.onerror = function () { SRC = null; search(msg, done); };
    worker.postMessage(msg);
  }

  function newRound() {
    clearTimeout(timer);
    tab = 'play'; shown = 1;
    var kind = KINDS[cfg.kind], i;
    round = { cards: [], targets: [], slots: [], ops: [], bot: null, done: false, flipped: false };
    for (i = 0; i < cfg.n; i++) { round.cards.push(kind.card()); round.slots.push(null); }
    for (i = 0; i < cfg.n - 1; i++) round.ops.push('+');
    for (i = 0; i < cfg.k; i++) round.targets.push(kind.target());
    var snap = round, start = Date.now(), minWait = 900 + Math.random() * 700;
    search({ cards: snap.cards, opSet: cfg.opSet, targets: snap.targets, mode: cfg.mode }, function (best) {
      if (snap !== round) return;
      // ponytail: the wait is only so the yellow light is visible
      timer = setTimeout(function () {
        snap.bot = best;
        if (snap === round && !drag) render();
      }, Math.max(0, minWait - (Date.now() - start)));
    });
    render();
  }

  // ---------- helpers ----------
  function fmt(x) { return isFinite(x) ? String(Number(x.toFixed(6))) : '?'; }
  function exprText(nums, ops) {
    return nums.map(function (x, i) { return (i ? ' ' + SYM[ops[i - 1]] + ' ' : '') + fmt(x); }).join('');
  }
  function colour(i) { return COLS[(cfg.kind === 'digits' ? round.cards[i] : i) % 4]; }
  function face(v) {
    var f = fmt(v);
    return '<span class="k">' + f + '</span><span class="o"><b class="' + (f.length > 2 ? 'sm' : '') + '">' + f +
      '</b></span><span class="k k2">' + f + '</span>';
  }
  function card(i, from, label, style) {
    return '<button type="button" class="card c-' + colour(i) + '" data-card="' + i + '" data-from="' + from + '"' +
      (style ? ' style="' + style + '"' : '') + ' aria-label="' + label + '">' + face(round.cards[i]) + '</button>';
  }
  function full() { return round.slots.indexOf(null) < 0; }
  function cardsOf(perm) { return perm.map(function (i) { return round.cards[i]; }); }
  function value() { return full() ? evaluate(cardsOf(round.slots), round.ops) : NaN; }

  var ROBOT = '<svg class="robo" viewBox="0 0 64 64" aria-hidden="true"><line x1="32" y1="5" x2="32" y2="15" stroke="#cfd8e3" stroke-width="3"/>' +
    '<circle class="bulb" cx="32" cy="6" r="5"/><rect x="9" y="15" width="46" height="38" rx="13" fill="#e8eef5" stroke="#9fb0c4" stroke-width="2"/>' +
    '<rect x="15" y="23" width="34" height="18" rx="9" fill="#1d2b3a"/><circle cx="25" cy="32" r="4" fill="#5ef2ff"/><circle cx="39" cy="32" r="4" fill="#5ef2ff"/>' +
    '<rect x="24" y="45" width="16" height="3" rx="1.5" fill="#9fb0c4"/><rect x="3" y="28" width="6" height="12" rx="3" fill="#9fb0c4"/>' +
    '<rect x="55" y="28" width="6" height="12" rx="3" fill="#9fb0c4"/></svg>';

  // ---------- render: table ----------
  function botRow() {
    var perm = round.done ? round.bot.perm : round.cards.map(function (_, i) { return i; });
    return perm.map(function (ci, j) {
      return (round.done && j ? '<span class="chip sm" aria-hidden="true">' + SYM[round.bot.ops[j - 1]] + '</span>' : '') +
        '<div class="flip' + (round.flipped ? ' up' : '') + '" style="--d:' + (j * 140) + 'ms"><div class="in">' +
        '<div class="face back"><span>ROBO</span></div>' +
        (round.done ? '<div class="face card c-' + colour(ci) + '">' + face(round.cards[ci]) + '</div>' : '') + '</div></div>';
    }).join('');
  }

  function liveText() {
    var left = round.slots.filter(function (x) { return x === null; }).length, s = left > 1 ? 's' : '';
    if (left) return 'Put ' + left + ' more card' + s + ' in the empty space' + s + '. The first card always counts as plus.';
    var v = value();
    if (isNaN(v)) return 'Oops! That sum breaks (dividing by 0, or way too big). Tap a sign chip to change it.';
    var gap = score(v, round.targets, cfg.mode);
    if (gap === 0) return 'That makes <strong>' + fmt(v) + '</strong>. Bullseye!';
    return 'That makes <strong>' + fmt(v) + '</strong>. You are <strong>' + fmt(gap) + '</strong> away' +
      (round.targets.length > 1 ? (cfg.mode === 'all' ? ' in total' : ' from the nearest target') : '') + '.';
  }

  function ribbon() {
    var v = value(), bv = evaluate(cardsOf(round.bot.perm), round.bot.ops);
    var head = { win: 'You beat Robo!', lose: 'Robo wins this one', tie: 'A tie! One chip each' }[round.result];
    return '<div class="ribbon ' + round.result + '" role="status"><b>' + head + '</b>' +
      '<span>You: ' + exprText(cardsOf(round.slots), round.ops) + ' = ' + fmt(v) + ', ' + fmt(score(v, round.targets, cfg.mode)) + ' away</span>' +
      '<span>Robo: ' + exprText(cardsOf(round.bot.perm), round.bot.ops) + ' = ' + fmt(bv) + ', ' + fmt(round.bot.score) + ' away</span></div>';
  }

  function tablePanel() {
    var thinking = !round.bot, v = value();
    var hand = round.cards.map(function (_, i) { return i; }).filter(function (i) { return round.slots.indexOf(i) < 0; });
    var mid = (hand.length - 1) / 2;
    var slots = round.slots.map(function (ci, s) {
      var chip = s ? '<button type="button" class="chip" data-op="' + (s - 1) + '"' + (round.done ? ' disabled' : '') +
        ' aria-label="Sign ' + SYM[round.ops[s - 1]] + ', press to change">' + SYM[round.ops[s - 1]] + '</button>' : '';
      return chip + '<div class="slot' + (ci === null ? '' : ' filled') + '" data-slot="' + s + '">' +
        (ci === null ? (s + 1) : card(ci, 'slot', 'Card ' + fmt(round.cards[ci]) + ' in space ' + (s + 1) + ', press to take back')) + '</div>';
    }).join('');
    var handHtml = hand.length ? hand.map(function (i, j) {
      return card(i, 'hand', 'Card ' + fmt(round.cards[i]) + ', press to place', '--r:' + ((j - mid) * 6) + 'deg;--y:' + (Math.abs(j - mid) * 5) + 'px');
    }).join('') : '<span class="empty">All your cards are on the table.</span>';
    var ready = full() && !isNaN(v);
    var acts = round.done
      ? '<button type="button" class="btn go" data-act="next">Next round</button>' +
        '<button type="button" class="btn" data-tab="think">How did Robo do it?</button>' +
        '<button type="button" class="btn" data-act="reset">New match</button>'
      : '<button type="button" class="btn go" data-act="submit"' + (!ready || thinking ? ' disabled' : '') + '>' +
        (ready && thinking ? 'Waiting for Robo…' : 'Show my hand!') + '</button>' +
        '<button type="button" class="btn" data-act="clear">Take cards back</button>' +
        '<button type="button" class="btn" data-act="deal">New cards</button>';
    return '<div class="seat ' + (thinking ? 'think' : 'ready') + '">' + ROBOT +
      '<div class="who"><b>Robo</b><span class="status" role="status">' + (thinking ? 'Robo is thinking…' : 'Robo is ready!') + '</span></div>' +
      '<div class="botcards">' + botRow() + '</div></div>' +
      '<div class="pot"><div class="bank you"><span class="pc">' + match.you + '</span>You</div>' +
      '<div class="mid"><small>Round ' + match.round + ' · Target' + (round.targets.length > 1 ? 's' : '') + '</small><div class="targets">' +
      round.targets.map(function (t) { return '<div class="card big c-wild" role="img" aria-label="Target ' + fmt(t) + '">' + face(t) + '</div>'; }).join('') +
      '</div></div><div class="bank bot"><span class="pc">' + match.bot + '</span>Robo</div></div>' +
      '<div class="slots">' + slots + '</div>' +
      (round.done ? ribbon() : '<p class="live" aria-live="polite">' + liveText() + '</p>') +
      (round.done ? '' : '<div class="hand" data-hand>' + handHtml + '</div>') +
      '<div class="acts">' + acts + '</div>';
  }

  // ---------- render: how Robo thinks ----------
  var WORDS = {
    start: ['Shuffle', 'Robo shuffles the cards and picks the signs at random.'],
    restart: ['Start over', 'Robo starts again with a fresh shuffle, just in case it missed something.'],
    better: ['Best so far!', 'Robo changes one thing (swaps two cards or flips a sign) and finds its closest sum yet.'],
    brave: ['Brave move', 'This one is worse! Robo keeps it anyway while it still feels brave. It might lead somewhere better.']
  };
  function steps() {
    var B = round.bot;
    return B.trace.concat([{ t: 'final', perm: B.perm, ops: B.ops, score: B.score, heat: 0, at: B.at }]);
  }

  function thinkPanel() {
    if (!round.done) {
      return '<div class="think-wait">' + ROBOT + '<p><b>Robo\'s working is top secret, for now!</b><br>' +
        'Play your hand first. After the reveal, come back here to see every step Robo took.</p>' +
        '<button type="button" class="btn go" data-tab="play">Back to the table</button></div>';
    }
    var B = round.bot, all = steps(), you = score(value(), round.targets, cfg.mode);
    var list = all.slice(0, shown).map(function (s) {
      var w = s.t === 'final' ? ['Final pick', 'Robo stops and plays the closest sum it saw. Yours was ' + fmt(you) + ' away.'] : WORDS[s.t];
      var nums = cardsOf(s.perm), h = Math.round(s.heat * 100);
      return '<li class="step s-' + s.t + '"><span class="tag">' + w[0] + '</span><p>' + w[1] + '</p>' +
        '<div class="ex">' + exprText(nums, s.ops) + ' = ' + fmt(evaluate(nums, s.ops)) + ' <small>' +
        (isFinite(s.score) ? fmt(s.score) + ' away' : 'breaks!') + '</small></div>' +
        '<div class="heat"><span>Bravery</span><i role="meter" aria-label="Bravery" aria-valuenow="' + h +
        '" aria-valuemin="0" aria-valuemax="100"><b style="width:' + h + '%"></b></i></div></li>';
    }).join('');
    var restarted = B.trace.some(function (e) { return e.t === 'restart'; });
    return '<p class="how-intro">Robo plays <b>hot and cold</b>. It starts out brave and tries silly moves. Bit by bit it gets fussy and keeps only better ones. ' +
      'This round Robo tried <b>' + B.tried.toLocaleString() + '</b> sums in ' + (B.ms < 1 ? 'under 1' : Math.round(B.ms)) + ' ms, changed its mind <b>' +
      B.kept.toLocaleString() + '</b> times, and found its answer on try <b>#' + B.at.toLocaleString() + '</b>.</p>' +
      '<div class="legend"><span><i class="lc"></i>Robo\'s try right now</span><span><i class="lb"></i>Best so far</span><span><i class="lt"></i>Target</span>' +
      (restarted ? '<span><i class="lr"></i>Start over</span>' : '') + '<span>Lower is closer. Numbered dots match the steps below.</span></div>' +
      '<div class="fig"><svg role="img" aria-label="Chart of how far Robo was from the target after each try"></svg></div>' +
      '<ol class="steps">' + list + '</ol><div class="acts">' +
      (shown < all.length
        ? '<button type="button" class="btn go" data-act="step">Next step (' + shown + ' of ' + all.length + ')</button>' +
          '<button type="button" class="btn" data-act="all">Show all</button>'
        : '<button type="button" class="btn go" data-tab="play">Back to the table</button>') + '</div>';
  }

  // Draw at real pixel size; redraw when the box resizes.
  function drawChart() {
    var s = root.querySelector('.fig svg');
    if (!s) return;
    var B = round.bot, C = B.curve, dots = steps().slice(0, shown);
    var fin = C.map(function (c) { return c[1]; }).filter(isFinite).sort(function (a, b) { return a - b; });
    var cap = Math.max(1, fin.length ? fin[Math.floor(fin.length * 0.9)] : 1); // ponytail: 90th percentile keeps one huge ^ value from flattening the rest
    function draw() {
      var W = s.clientWidth, H = s.clientHeight, pl = 40, pr = 14, pt = 16, pb = 28, X = B.tried || 1;
      function x(v) { return (pl + v / X * (W - pl - pr)).toFixed(1); }
      function y(v) { return (pt + (1 - Math.min(isFinite(v) ? v : cap, cap) / cap) * (H - pt - pb)).toFixed(1); }
      var cur = C.map(function (c) { return x(c[0]) + ',' + y(c[1]); }).join(' ');
      var best = C.map(function (c, i) { return i ? 'H' + x(c[0]) + 'V' + y(c[2]) : 'M' + x(c[0]) + ',' + y(c[2]); }).join('');
      var rs = B.trace.filter(function (e) { return e.t === 'restart'; }).map(function (e) {
        return '<line class="rs" x1="' + x(e.at) + '" x2="' + x(e.at) + '" y1="' + pt + '" y2="' + (H - pb) + '"/>';
      }).join('');
      var marks = dots.map(function (e, j) {
        var now = j === dots.length - 1, cy = y(e.score);
        return '<g class="dot' + (now ? ' now' : '') + '"><circle cx="' + x(e.at) + '" cy="' + cy + '" r="' + (now ? 11 : 8) + '"/>' +
          '<text x="' + x(e.at) + '" y="' + (+cy + 4) + '">' + (j + 1) + '</text></g>';
      }).join('');
      s.innerHTML = rs + '<line class="tg" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"/>' +
        '<text class="ax" x="' + (pl - 6) + '" y="' + (H - pb + 4) + '" text-anchor="end">0</text>' +
        '<text class="ax" x="' + (pl - 6) + '" y="' + (pt + 4) + '" text-anchor="end">' + fmt(Math.round(cap * 10) / 10) + '</text>' +
        '<text class="ax" x="' + pl + '" y="' + (H - 8) + '">away from target</text>' +
        '<text class="ax" x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end">' + X.toLocaleString() + ' tries</text>' +
        '<polyline class="cur" points="' + cur + '"/><path class="best" d="' + best + '"/>' + marks;
    }
    ro = new ResizeObserver(draw);
    ro.observe(s);
  }

  // ---------- render: settings ----------
  function opt(label, key, list) {
    return '<div class="opt"><span>' + label + '</span>' + list.map(function (o) {
      var on = cfg[key] === o[0];
      return '<button type="button" class="pill' + (on ? ' on' : '') + '" data-set="' + key + "\" data-val='" + JSON.stringify(o[0]) +
        "' aria-pressed=\"" + on + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function render() {
    if (ro) { ro.disconnect(); ro = null; }
    root.innerHTML =
      '<div class="tabs" role="tablist">' +
      '<button type="button" role="tab" class="tab" aria-selected="' + (tab === 'play') + '" data-tab="play">Play</button>' +
      '<button type="button" role="tab" class="tab" aria-selected="' + (tab === 'think') + '" data-tab="think">How Robo thinks</button></div>' +
      '<div class="felt">' + (tab === 'play' ? tablePanel() : thinkPanel()) + '</div>' +
      '<details class="settings"' + (settingsOpen ? ' open' : '') + '><summary>Make it harder</summary>' +
      opt('Card numbers', 'kind', Object.keys(KINDS).map(function (k) { return [k, KINDS[k].label]; })) +
      opt('How many cards', 'n', [3, 4, 5, 6, 7, 8].map(function (x) { return [x, String(x)]; })) +
      opt('Signs', 'opSet', OP_SETS.map(function (s, i) { return [i, s.map(function (o) { return SYM[o]; }).join(' ')]; })) +
      opt('Targets', 'k', [[1, 'One'], [3, 'Three']]) +
      (cfg.k > 1 ? opt('Win by', 'mode', [['any', 'Closest to any'], ['all', 'Closest to all']]) : '') +
      '</details>';
    if (tab === 'think' && round.done) drawChart();
    if (tab === 'play' && round.done && !round.flipped) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          root.querySelectorAll('.flip').forEach(function (f) { f.classList.add('up'); });
          round.flipped = true;
        });
      });
    }
  }

  function submit() {
    var mine = score(value(), round.targets, cfg.mode), bot = round.bot.score;
    round.done = true;
    if (Math.abs(mine - bot) < 1e-9) { match.you++; match.bot++; round.result = 'tie'; }
    else if (mine < bot) { match.you++; round.result = 'win'; }
    else { match.bot++; round.result = 'lose'; }
    render();
  }

  // ---------- input: taps and keys ----------
  root.addEventListener('toggle', function (e) { settingsOpen = e.target.open; }, true);
  root.addEventListener('click', function (e) {
    if (justDragged) return;
    var t = e.target.closest('button');
    if (!t || t.disabled) return;
    var d = t.dataset;
    if (d.tab) { tab = d.tab; render(); return; }
    if (d.set) { cfg[d.set] = JSON.parse(d.val); match.round = 1; newRound(); return; }
    if (d.op !== undefined) {
      var set = OP_SETS[cfg.opSet], j = +d.op;
      round.ops[j] = set[(set.indexOf(round.ops[j]) + 1) % set.length];
      render(); return;
    }
    if (d.card !== undefined) {
      if (round.done) return;
      var i = +d.card, S = round.slots;
      if (d.from === 'hand') { var s = S.indexOf(null); if (s >= 0) S[s] = i; }
      else S[S.indexOf(i)] = null;
      render(); return;
    }
    if (d.act === 'submit') submit();
    else if (d.act === 'clear') { round.slots = round.slots.map(function () { return null; }); render(); }
    else if (d.act === 'deal') newRound();
    else if (d.act === 'next') { match.round++; newRound(); }
    else if (d.act === 'reset') { match = { you: 0, bot: 0, round: 1 }; newRound(); }
    else if (d.act === 'step') { shown++; render(); }
    else if (d.act === 'all') { shown = steps().length; render(); }
  });

  // ---------- input: drag and drop (Pointer Events: one path for mouse, pen and touch) ----------
  function under(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.closest('[data-slot],[data-hand]');
  }
  function clearOver(keep) {
    root.querySelectorAll('.over').forEach(function (x) { if (x !== keep) x.classList.remove('over'); });
  }
  root.addEventListener('pointerdown', function (e) {
    var c = e.target.closest('[data-card]');
    if (!c || round.done || e.button > 0) return;
    drag = { c: c, i: +c.dataset.card, x: e.clientX, y: e.clientY, gh: null };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.gh) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      var r = drag.c.getBoundingClientRect();
      drag.ox = drag.x - r.left; drag.oy = drag.y - r.top;
      drag.gh = drag.c.cloneNode(true);
      drag.gh.classList.add('ghost');
      drag.gh.removeAttribute('style');
      drag.gh.style.width = r.width + 'px'; drag.gh.style.height = r.height + 'px';
      root.appendChild(drag.gh);
      drag.c.classList.add('lifted');
    }
    e.preventDefault();
    drag.gh.style.transform = 'translate(' + (e.clientX - drag.ox) + 'px,' + (e.clientY - drag.oy) + 'px) rotate(-5deg) scale(1.08)';
    var o = under(e);
    clearOver(o);
    if (o) o.classList.add('over');
  }, { passive: false });
  function drop(e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.gh) return;
    d.gh.remove(); clearOver(null);
    justDragged = true; setTimeout(function () { justDragged = false; }, 0); // swallow the click that follows a drag
    var o = e.type === 'pointerup' ? under(e) : null, S = round.slots, from = S.indexOf(d.i);
    if (o && o.dataset.slot !== undefined) { var s = +o.dataset.slot; if (from >= 0) S[from] = S[s]; S[s] = d.i; } // a card already there swaps back
    else if (o && from >= 0) S[from] = null; // dropped on the hand
    render();
  }
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);

  newRound();
})();
