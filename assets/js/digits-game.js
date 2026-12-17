/* "Beat the Best" for the Digits Place post.
   Mounts into #digits-game (which also carries the .addsub class, so it reuses the Beat the Bot table styles).
   The Game Master draws one card at a time; tap an empty slot to place it. After the last card you see the
   theoretical best arrangement of the same cards. Score lives in memory only. */
(function () {
  var GOALS = [['largest', 'Largest', 1], ['even', 'Largest even', 2], ['div4', 'Divisible by 4', 4], ['div8', 'Divisible by 8', 8]];
  var PLACES = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands', 'Hundred thousands'];
  var COLS = ['red', 'blue', 'green', 'yellow'];

  // Biggest number divisible by d that uses every digit once, or null if none exists.
  // ponytail: brute force over all orders, 720 at most for 6 digits; fine for any goal
  function best(digits, d) {
    var top = -1, n = digits.length;
    (function go(used, x, k) {
      if (k === n) { if (x % d === 0 && x > top) top = x; return; }
      for (var i = 0; i < n; i++) if (!(used >> i & 1)) go(used | 1 << i, x * 10 + digits[i], k + 1);
    })(0, 0, 0);
    return top < 0 ? null : top;
  }

  if (typeof module === 'object' && module.exports) module.exports = { best: best };
  if (typeof document === 'undefined') return;
  var root = document.getElementById('digits-game');
  if (!root) return;

  var cfg = { goal: 0, n: 5, repl: false };
  var score = { perfect: 0, played: 0, short: 0 };
  var deck, card, board, res, open = false;

  function draw() { return cfg.repl ? Math.floor(Math.random() * 10) : deck.pop(); }
  function newRound() {
    deck = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (var i = 9; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    board = []; for (i = 0; i < cfg.n; i++) board.push(null);
    card = draw(); res = null;
    render();
  }

  function face(v, extra) {
    return '<span class="card ' + (extra || '') + ' c-' + COLS[v % 4] + '"><span class="k">' + v + '</span><span class="o"><b>' + v +
      '</b></span><span class="k k2">' + v + '</span></span>';
  }
  function pad(x) { var s = String(x); while (s.length < cfg.n) s = '0' + s; return s; }
  function placed() { return board.filter(function (x) { return x !== null; }).length; }

  function result() {
    var d = GOALS[cfg.goal][2], mine = +board.join(''), top = best(board, d);
    if (top === null) return { cls: 'tie', head: 'Free pass', free: true, lines: ['No order of these cards is divisible by ' + d + '. Nobody can win this round.'] };
    var lines = ['You: ' + pad(mine), 'Best possible: ' + pad(top)];
    // shortfall: how far below the best, as a % of it; an invalid number is 100% short
    if (mine === top) return { cls: 'win', head: 'Perfect!', lines: lines, perfect: true, short: 0 };
    if (mine % d) return { cls: 'lose', head: 'Invalid', short: 100, lines: lines.concat(pad(mine) + ' is not divisible by ' + d + ', so it is 100% short.') };
    var pct = (top - mine) / top * 100;
    return { cls: 'lose', head: (top - mine).toLocaleString() + ' short (' + pct.toFixed(1) + '%)', lines: lines, short: pct };
  }

  function render() {
    var done = card === null, r = res;
    var slots = board.map(function (v, i) {
      return '<div class="col"><button type="button" class="slot' + (v === null ? '' : ' filled') + '" data-slot="' + i + '"' +
        (v !== null || done ? ' disabled' : '') + ' aria-label="' + PLACES[cfg.n - 1 - i] + (v === null ? ', empty' : ', ' + v) + '">' +
        (v === null ? '' : face(v)) + '</button><small>' + PLACES[cfg.n - 1 - i] + '</small></div>';
    }).join('');
    root.innerHTML =
      '<div class="felt"><div class="pot">' +
      '<div class="bank you"><span class="pc">' + score.perfect + '</span>Perfect</div>' +
      '<div class="mid"><small>' + GOALS[cfg.goal][1] + (done ? ' · Round over' : ' · Card ' + (placed() + 1) + ' of ' + cfg.n) + '</small>' +
      '<div class="targets">' + (done ? '<span class="card big c-wild"><span class="o"><b>✓</b></span></span>' : face(card, 'big')) + '</div></div>' +
      '<div class="bank bot"><span class="pc">' + score.played + '</span>Rounds</div></div>' +
      '<div class="slots">' + slots + '</div>' +
      (done
        ? '<div class="ribbon ' + r.cls + '" role="status"><b>' + r.head + '</b><span>' + r.lines.join('</span><span>') + '</span></div>'
        : '<p class="live" aria-live="polite">The Game Master drew <strong>' + card + '</strong>. Tap a slot. No take-backs!</p>') +
      '<div class="acts"><button type="button" class="btn go" data-act="deal">' + (done ? 'Next round' : 'Start over') + '</button></div></div>' +
      '<details class="settings"' + (open ? ' open' : '') + '><summary>Change the game</summary>' +
      opt('Goal', 'goal', GOALS.map(function (g, i) { return [i, g[1]]; })) +
      opt('Digits', 'n', [3, 4, 5, 6].map(function (x) { return [x, String(x)]; })) +
      opt('Cards go back', 'repl', [[false, 'No'], [true, 'Yes']]) + '</details>';
  }

  function opt(label, key, list) {
    return '<div class="opt"><span>' + label + '</span>' + list.map(function (o) {
      return '<button type="button" class="pill' + (cfg[key] === o[0] ? ' on' : '') + '" data-set="' + key + "\" data-val='" +
        JSON.stringify(o[0]) + "' aria-pressed=\"" + (cfg[key] === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  root.addEventListener('toggle', function (e) { open = e.target.open; }, true);
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t || t.disabled) return;
    var d = t.dataset;
    if (d.slot !== undefined) {
      board[+d.slot] = card;
      card = placed() < cfg.n ? draw() : null;
      if (card === null) {
        res = result();
        if (!res.free) {
          score.played++; score.short += res.short; if (res.perfect) score.perfect++;
          res.lines.push('Your average: ' + (score.short / score.played).toFixed(1) + '% short');
        }
      }
      render();
    } else if (d.set) { cfg[d.set] = JSON.parse(d.val); score = { perfect: 0, played: 0, short: 0 }; newRound(); }
    else if (d.act === 'deal') newRound();
  });

  newRound();
})();
