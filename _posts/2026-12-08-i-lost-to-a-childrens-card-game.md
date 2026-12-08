---
title: "I Lost to a Children's Card Game, and So Did AI..."
subtitle: "Three UNO cards, plus and minus, get as close as you can. Easy for a ten-year-old, until you change one rule. Then you need knapsacks, Starbucks maths, and a hiker lost in the fog."
date: 2026-12-08
category: Algorithms
tags: [Algorithms, Scalable Algorithms, Subset Sum, Dynamic Programming, Local Search]
abstract: "A primary school icebreaker asks you to combine three cards with + and − to get close to a target. Loosen one rule at a time (more cards, bigger numbers, more operators, more targets) and the same game walks through brute force, Subset Sum, meet in the middle, approximation schemes, beam search and simulated annealing. Ends with a game where you can try to beat the bot."
cover: /assets/images/covers/i-lost-to-a-childrens-card-game.jpg
comments: true
math: true
---

*This post was proofread with the assistance of AI.*

---

"For icebreakers today, let us play a simple maths game."

I should have taken that as my cue to leave. This was a training session for volunteers who coach primary school maths, and the game was pitched at ten-year-olds. Solving it properly took me through decades of computer science papers.

The rules fit on a card. Take ten UNO cards numbered 0 to 9. Draw one: that is the target. Draw three more: those are your action cards. Use every action card once, in any order, with + or − between them, and land as close to the target as you can. The first card must be positive. The smallest gap wins.

🃏 *Want to play first? [Jump to the game](#beat-the-bot) and take on the bot, then come back.*

![A target card showing 5 and action cards 2, 5 and 9. The expression 9 − 5 + 2 makes 6, a gap of 1](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/uno-deal.svg)

Try it with 2, 5 and 9, target 5. The ten-year-olds slapped down 9 − 5 + 2 = 6, one away, in about five seconds. I got the same answer and then made the mistake of asking whether it was the best one.

That is how I lost to a children's card game. They had an answer; I had two questions. Is 6 the best? And can I find the best without trying everything?

## Level 1: three digits, one target, + and −

Everyone starts with *brute force*: try every combination. It sounds laughable until it finishes faster than you can laugh.

With only + and −, card order never matters, so each card just gets a sign: $2^3 = 8$ patterns, minus the banned −2 − 5 − 9, leaves seven outcomes.

![A number line with the seven reachable values from 2, 5 and 9. The closest to the target 5 is 6](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/seven-outcomes.svg)

The children were right: 6 is the best. Computer scientists write the cost as $O(1)$, "constant time": [Big-O](https://www.geeksforgeeks.org/dsa/analysis-algorithms-big-o-analysis/) says how the work grows as the input grows, and seven checks never grows.

Every expression is also a tree, which primary schools call a *number bond*:

![The number bond for 9 − 5 + 2: 9 and 5 join with a minus to make 4, then 4 and 2 join with a plus to make 6](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/number-bond.svg)

## Level 2: three digits, one target, + − × ÷

× and ÷ make numbers swing, and bring edge cases: division by zero, fractions, negatives. Order and brackets now matter too. Count the number bonds: 6 card orders × 16 operator pairs × 2 bracket shapes, (a ∘ b) ∘ c or a ∘ (b ∘ c), makes 192. Still $O(1)$, still done before the teacher finishes taking attendance.

## Level 3: n digits, one target, + and −

Now let the children draw as many cards as they like. Brute force needs $O(2^n)$ checks, because every extra card doubles the work. Thirty cards means a billion expressions. For a children's game.

The way out is to notice that this game is a well-studied problem in disguise: **[Subset Sum](https://www.geeksforgeeks.org/dsa/subset-sum-problem-dp-25/)**, which asks for a group of numbers whose total is as close as possible to a target.

### Two piles of coins

Picture each card as a coin. All the coins start in a plus pile. To build an expression, move some of them into a minus pile.

![Coins 2, 3 and 5 in the plus pile and coin 7 in the minus pile. The answer is S − 2P](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/two-piles.svg)

If $S$ is the total of all the coins and $P$ is the total in the minus pile, then

$$\text{answer} = (\text{plus pile}) - (\text{minus pile}) = (S - P) - P = S - 2P$$

Once each card carries its own sign, everything is addition, and addition ignores order and brackets. The only decision is which coins go into the minus pile (not all of them: the first card must be positive). To hit target $T$, we want a minus pile worth as close to $(S - T)/2$ as possible.

With cards 2, 3, 5, 7 and target 3, $S = 17$, so the minus pile should total 7. The pile {7} works: 2 + 3 + 5 − 7 = 3. So does {2, 5}: 3 + 7 − 2 − 5 = 3. This is Subset Sum, the narrow cousin of the [*knapsack problem*](https://www.geeksforgeeks.org/dsa/0-1-knapsack-problem-dp-10/), where you pack items into a bag to hit a weight limit.

### Remember the sums, not the choices

Only the totals matter, not which coins made them. Keep a checklist: a row of boxes numbered 0, 1, 2…, with a tick on every total you can make. Each new coin copies the ticks, shifted right by its value: if you could make 3 before, with a 5 you can now make 8. This is [*dynamic programming*](https://www.geeksforgeeks.org/competitive-programming/dynamic-programming/) (DP): build the big answer from stored answers to smaller questions.

![A grid with a row per coin and boxes for totals 0 to 17. Each coin adds new ticks by shifting the previous row. Box 7 is reachable](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/checklist-dp.svg)

```python
def closest(cards, target):
    S = sum(cards)
    reach = {0}                              # minus-pile totals we can make
    for c in cards:
        reach |= {p + c for p in reach}      # put c in the minus pile, or don't
    reach.discard(S)                         # every card negative: not allowed
    P = min(reach, key=lambda p: abs(S - 2 * p - target))
    return S - 2 * P                         # closest(range(10), 5) -> 5
```

Digits keep the row short: $n$ coins never total more than $9n$, so it has $O(n)$ boxes. With only ten kinds of coin, count them (five 2s, two 7s…) and handle each kind in one sweep: the [*bounded knapsack*](https://cp-algorithms.com/dynamic_programming/knapsack.html) (appendix A1). Ten sweeps of $9n$ boxes is $O(n)$. A problem that looked like $2^n$ now grows in a straight line.

## Level 4: n integers, one target, + and −

Digits came with a speed limit. Integers do not. Think of the row of boxes as a ruler with one tick per possible total: twenty digits need 180 ticks, twenty numbers in the millions need tens of millions, walked once per card. Fast for small numbers, slow for big ones: that is [*pseudo-polynomial*](https://en.wikipedia.org/wiki/Pseudo-polynomial_time).

Without that cap, Subset Sum is officially hard. The yes/no version ("can I hit $T$ exactly?") is [*NP-complete*](https://www.geeksforgeeks.org/dsa/introduction-to-np-completeness/), and appeared on [Richard Karp's 1972 list](https://doi.org/10.1007/978-1-4684-2001-2_9). Nobody knows a method that is fast on every input; finding one would settle [P versus NP](https://www.claymath.org/millennium/p-vs-np/) and win a million dollars. Our closest-gap version is *NP-hard*, since a gap of 0 answers the yes/no question.

So there is no perfect method. There are two good tricks.

### Meet in the middle: the Starbucks gift card

Nearly Christmas, I have a 20-dollar Starbucks gift card and stand in Singapore's biggest Starbucks, at Jewel Changi Airport. I want one drink and one pastry, as close to 20 dollars as I can, from what feels like 1,000 of each.

Trying every pair is a million checks. Instead, I sort the drink prices in OneNote, then for each pastry look up "how much is left?" with [binary search](https://www.geeksforgeeks.org/dsa/binary-search/): about 10 steps. Roughly 1,000 lookups instead of a million.

The game splits the same way, a trick called [*meet in the middle*](https://www.geeksforgeeks.org/dsa/meet-in-the-middle/). Divide the cards into two halves: every sum of the left half is a drink, every sum of the right half is a pastry, and the answer is *left sum + right sum*. With cards 8, 3, 6, 5 and target 10:

| Half | All + − combinations | Sums |
|---|---|---|
| Left {8, 3} | +8+3, +8−3, −8+3, −8−3 | 11, 5, −5, −11 |
| Right {6, 5} | +6+5, +6−5, −6+5, −6−5 | 11, 1, −1, −11 |

Left sum 11 needs −1 from the right, and the right half has −1. Exact hit: 8 + 3 − 6 + 5 = 10.

![Brute force fans out into 16 paths from one start point. Meet in the middle grows two small fans of 4 paths that meet](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/mitm-trumpet.svg)

Brute force costs $O(2^n)$. Meet in the middle, from [Horowitz and Sahni (1974)](https://doi.org/10.1145/321812.321823), costs about $2 \times 2^{n/2}$ plus sorting.

| Cards | Brute force | Meet in the middle |
|---|---|---|
| 20 | ~1 million | ~2,000 |
| 40 | ~1.1 trillion | ~2 million |

Hours shrink to well under a second. It is still exponential, but the exponent is halved.

### The FPTAS: settling for close enough

Impatient humans *satisfice*: we settle for good enough, as I wrote in the [Monte Carlo post]({{ '/algorithms/i-brought-a-casino-to-a-childrens-game/' | relative_url }}). A [*fully polynomial-time approximation scheme*](https://en.wikipedia.org/wiki/Polynomial-time_approximation_scheme) (FPTAS) is satisficing with a written guarantee.

We still want a minus pile near $Q = (S - T)/2$, but with big numbers the list of totals can double with every card. The fix is shopper's rounding: 9.95, 9.99 and 10.00 all read as "about 10", so keep one total per cluster. After each card:

1. Merge: add the new card to every total, and combine the result with the old list.
2. Cap: drop totals above $2Q = S - T$; they can never beat an empty minus pile.
3. Trim: keep a total only if it is more than $(1 + \delta)$ times the last one kept. Setting $\delta = \varepsilon / 2n$ keeps the total error across $n$ cards to about $\varepsilon$.
4. Finish: pick the kept total closest to $Q$.

With cards 8, 3, 6, 5 and target 10, $S = 22$, $Q = 6$ and the cap is 12. I exaggerate $\delta$ to 20% so the trimming is visible; real runs use something like 0.01%.

| Add | Merged and capped | Kept after trimming |
|---|---|---|
| 8 | 0, 8 | 0, 8 |
| 3 | 0, 3, 8, 11 | 0, 3, 8, 11 |
| 6 | 0, 3, 6, 8, 9, 11 | 0, 3, 6, 8, 11 (9 is within 20% of 8) |
| 5 | 0, 3, 5, 6, 8, 11 | 0, 3, 5, 8, 11 (6 is within 20% of 5) |

![Four rows of dots on a number line from 0 to 12. Dropped totals are crossed out. The exact answer 6 is dropped in the last round and 5 is picked](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/fptas-trim.svg)

The kept total closest to 6 is 5, giving $22 - 2 \times 5 = 12$, two off. The exact answer was trimmed as "close enough" to 5. On four small cards, a bad deal. On a hundred cards worth billions, the exact list could hold billions of totals; the trimmed one stays in the thousands. Guaranteed close, never promised exact (appendix A2).

## Level 5: n integers, one target, + − × ÷

Thought this was over? Bring back × and ÷, and the two piles stop working: 2 × 3 + 4 = 10 but 2 + 3 × 4 = 14. Exact solvers, like those built for TV numbers games, must try every way to group the cards and every value each group makes. Both counts explode. Approximation fails too.

### When approximation collapses

Subtract two nearly equal heights measured with a rough ruler, and the difference is mostly ruler error. This [*catastrophic cancellation*](https://en.wikipedia.org/wiki/Catastrophic_cancellation) breaks approximation: multiplication enlarges each small blur, and subtraction cancels everything but the blur. Cards 27, 37, 50 and 49,949, target 1:

![Exactly, 27 × 37 × 50 − 49,949 = 1. Rounding 999 up to 1,000 gives 51 instead](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/cancellation.svg)

27 × 37 is 999, and rounding it up to 1,000 is a 0.1% blur. After × 50 and − 49,949, it becomes an error of 50 on a puzzle with an exact answer.

### Search instead of solve

So we drop the guarantees and search smartly. We can always measure the distance to the target, which is all *informed search* needs: classic AI techniques such as best-first search, [A\*](https://www.geeksforgeeks.org/dsa/a-search-algorithm/) and [hill climbing](https://www.geeksforgeeks.org/artificial-intelligence/introduction-hill-climbing-artificial-intelligence/). None of them promises the best answer, and you are about to watch one lose. I will use two from the [*local search*](https://en.wikipedia.org/wiki/Local_search_%28optimization%29) branch.

Local search is finding a hilltop in thick fog: you cannot see the summit, but you can feel which way is up, so you keep stepping uphill. Each spot is an arrangement of cards and operators, a step is one small change, and height is closeness to the target:

![A landscape of closeness to the target. A hill climber is stuck on a low peak while the annealing path dips through a valley to the highest peak](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/local-search-landscape.svg)

The danger is a small hill: every step goes down, so you stop, though a taller hill stands nearby. The upside: you always hold a decent answer, ready when the deadline arrives.

Both examples use cards 8, 3, 6, 5 in a fixed order, + − × ÷, and target 10. Lower distance is better.

### Beam search: a talent show with two winners

[Beam search](https://www.geeksforgeeks.org/machine-learning/introduction-to-beam-search-algorithm/) builds the expression left to right and keeps only the best few partial expressions each round. Two settings control it: the *beam width* $W$, how many survive each round, and the *branching factor* $B$, how many operators each survivor tries (the ones that score best). With $W = B = 2$:

![The beam search rounds as a tree. Two branches are pruned in round 2 and 8 + 3 − 6 + 5 = 10 is found in round 3](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/i-lost-to-a-childrens-card-game/beam-tree.svg)

The shortlist never exceeds $B \times W = 4$, however many cards. The catch: a partial score only guesses at the final one. 8 + 3 × 6 = 26 looks hopeless, but swap the last card for 16 and 8 + 3 × 6 − 16 = 10 is the only exact answer, on a branch already thrown away. A wider beam is safer but slower.

### Simulated annealing: the hiker in the fog

[Simulated annealing](https://www.geeksforgeeks.org/artificial-intelligence/what-is-simulated-annealing/) always holds one complete expression. Each step, it changes one random operator:

- A better result is always accepted.
- A worse result is accepted with probability $e^{-\text{(how much worse)}/\text{temperature}}$.
- The temperature starts high, so it explores, and cools over time, so it gets picky.

A hot hiker will walk downhill for a while to find a taller hill; a cold one only climbs. The name comes from metalwork: heat, then cool slowly so the metal settles into a strong state ([Kirkpatrick, Gelatt and Vecchi, 1983](https://doi.org/10.1126/science.220.4598.671)).

| Step | Temp | Change | Expression | Value | Distance | Decision |
|---|---|---|---|---|---|---|
| 0 | 50 | random start | 8 × 3 × 6 − 5 | 139 | 129 | |
| 1 | 50 | 2nd × → + | 8 × 3 + 6 − 5 | 25 | 15 | better ✓ |
| 2 | 50 | 1st × → + | 8 + 3 + 6 − 5 | 12 | 2 | better ✓ |
| 3 | 50 | 3rd − → × | 8 + 3 + 6 × 5 | 41 | 31 | worse by 29: $e^{-29/50} \approx$ 56%, rolled yes ✓ |
| 4 | 5 | 1st + → × | 8 × 3 + 6 × 5 | 54 | 44 | worse by 13: $e^{-13/5} \approx$ 7%, rolled no ✗ |
| 5 | 5 | 3rd × → + | 8 + 3 + 6 + 5 | 22 | 12 | better ✓ |
| 6 | 5 | 2nd + → − | **8 + 3 − 6 + 5** | **10** | **0** | 🎯 |

(Cooling steps between 3 and 4 skipped.) Step 3 looks like a blunder, distance 2 to 31, but that walk downhill is how annealing leaves a small hill. Without it, the AI loses: a hill climber stops for good at step 2, since every single change to 8 + 3 + 6 − 5 = 12 makes things worse, though the exact answer is two changes away. A ten-year-old who shrugs and tries something silly gets there first.

## Level 6: n integers, + − × ÷, k targets

The final boss… deals no damage.

For exact methods, extra targets are nearly free: the row of boxes and the half-lists already hold every reachable answer, so each target is one lookup. Local search is the exception, because the target steers it: k runs, or one run scoring the smallest gap (any) or the sum of gaps (all).

## Scoreboard: all 16 variants, grouped

Two sizes × two kinds of number × two operator sets × one or many targets makes 16 variants.

| Variants | Best tool | Cost | Exact? |
|---|---|---|---|
| 3 cards, any numbers, any operators | brute force | $O(1)$, or $O(k)$ for k targets | yes |
| n digits, + − | bounded knapsack | $O(n)$ + k lookups | yes |
| n integers, + − | DP / meet in the middle / FPTAS | pseudo-poly / $2^{n/2}$ / poly, + k lookups | yes / yes / within ε |
| n integers, + − × ÷ | beam search, annealing | your time budget, × k for k targets | no |
| n digits, + − × ÷ | local search for now | your time budget | open question |

Three things set the boundaries: input size decides whether brute force survives, number size whether the ruler stays short, and operators whether any structure is left to exploit. The last row still bugs me: small numbers, yet no fast exact method that I know of.

### Expansion packs

- Exponents: values grow into towers, and ^ is neither commutative nor associative.
- Modulo: % keeps values small, which might make some variants easier.
- Floats: the integer checklist stops working, and rounding error joins the game.

## What the children already knew

The children never asked whether 6 was the best. They grabbed a good answer fast, tried something silly when stuck, and moved on. That is simulated annealing minus the paper, and for most real problems, the right instinct.

What they cannot tell yet is whether "good enough" is a guess or a proof. Now I can, even for thirty cards.

You rarely need to invent the wheel; you need to reframe your problem until it looks like one mathematicians have already studied. Everything changed the moment this card game became Subset Sum. And scaling is never free: a recipe that works in a beaker can fail in a factory. Somewhere in your week is a problem that is secretly a knapsack.

🍽️ _With × and ÷ but only digits, does the problem stay polynomial? I don't know. Do you?_

🍽️ _Which problem in your week is an old problem wearing a new costume?_

🍽️ _Would you take the bot's good-enough answer in one second, or the exact one tomorrow?_

## Beat the bot

You and Robo the bot get the same cards. Drag your cards into the spaces on the table (or tap them), tap a chip to switch between + and −, then press **Show my hand!** Robo's light is yellow while it thinks and green when it is ready, and its cards stay face down until you show yours. Smaller gap wins a chip. Afterwards, open **How Robo thinks** to replay its simulated annealing step by step. Start with three digits, then open *Make it harder* and try 8 integers with ^ and %. Beat the bot? Post a screenshot in the comments.

<div id="addsub-game" class="addsub"></div>
<script src="{{ '/assets/js/addsub-game.js' | relative_url }}" defer></script>

---

# Appendix

## A1. The bounded knapsack in one sweep per coin type

Adding "up to $c$ coins of value $d$" naively costs $O(c)$ per box. Split the boxes by remainder mod $d$; within each group, "is any of the last $c$ boxes reachable?" is a sliding-window count, $O(1)$ per box. Each coin type therefore costs $O(9n)$, not $O(9n \times c)$.

## A2. The FPTAS guarantee

Trimming always keeps a slightly smaller stand-in for every total it drops, so the true best total $P^*$ has a kept neighbour within a factor $\varepsilon$ below it. The final gap is therefore at most the best possible gap plus $2\varepsilon Q$, a tiny fraction of the target's size. (A promise of "within $\varepsilon$ of the best gap" would also answer the NP-hard exact-hit question.)

It is *fully polynomial* because the trimmed list holds about $\frac{n}{\varepsilon}\log Q$ totals. The exact checklist grew with the *size* of $Q$; this one grows with the number of *digits* in $Q$. Total time is about $O\left(\frac{n^2 \log Q}{\varepsilon}\right)$. (Textbook version: Cormen et al., *Introduction to Algorithms*, Section 35.5.)

## A3. References

* Karp, R. M. (1972). [*Reducibility Among Combinatorial Problems.*](https://doi.org/10.1007/978-1-4684-2001-2_9) Subset Sum and knapsack among the first NP-complete problems.
* Horowitz, E. and Sahni, S. (1974). [*Computing Partitions with Applications to the Knapsack Problem.*](https://doi.org/10.1145/321812.321823) Journal of the ACM. Meet in the middle.
* Ibarra, O. H. and Kim, C. E. (1975). [*Fast Approximation Algorithms for the Knapsack and Sum of Subset Problems.*](https://doi.org/10.1145/321906.321909) Journal of the ACM. The first FPTAS for these problems.
* Cormen, T. H., Leiserson, C. E., Rivest, R. L. and Stein, C. *Introduction to Algorithms*, Section 35.5. The trimming FPTAS used in Level 4.
* Kirkpatrick, S., Gelatt, C. D. and Vecchi, M. P. (1983). [*Optimization by Simulated Annealing.*](https://doi.org/10.1126/science.220.4598.671) Science.

## A4. Learn more

Friendly tutorials, roughly in the order the post uses them:

* [Big-O analysis](https://www.geeksforgeeks.org/dsa/analysis-algorithms-big-o-analysis/) (GeeksforGeeks)
* [Subset Sum with DP](https://www.geeksforgeeks.org/dsa/subset-sum-problem-dp-25/) (GeeksforGeeks) and the [Subset Sum overview](https://en.wikipedia.org/wiki/Subset_sum_problem) (Wikipedia)
* [0/1 knapsack](https://www.geeksforgeeks.org/dsa/0-1-knapsack-problem-dp-10/) (GeeksforGeeks) and [bounded knapsack](https://cp-algorithms.com/dynamic_programming/knapsack.html) (cp-algorithms)
* [NP-completeness](https://www.geeksforgeeks.org/dsa/introduction-to-np-completeness/) (GeeksforGeeks)
* [Meet in the middle](https://www.geeksforgeeks.org/dsa/meet-in-the-middle/) (GeeksforGeeks)
* [Approximation schemes](https://en.wikipedia.org/wiki/Polynomial-time_approximation_scheme) (Wikipedia)
* [Hill climbing](https://www.geeksforgeeks.org/artificial-intelligence/introduction-hill-climbing-artificial-intelligence/), [beam search](https://www.geeksforgeeks.org/machine-learning/introduction-to-beam-search-algorithm/) and [simulated annealing](https://www.geeksforgeeks.org/artificial-intelligence/what-is-simulated-annealing/) (GeeksforGeeks)

The game's source is [`assets/js/addsub-game.js`](https://github.com/choonyongchan/thoughtsofaservant/blob/main/assets/js/addsub-game.js) in this blog's repository.

*Cover image: [UNO card game](https://thefamilywithoutborders.com/wp-content/uploads/2014/12/06_2014_Best-christmas-presents_Uno-card-game.jpg) by [The Family Without Borders](https://thefamilywithoutborders.com/), cropped.*
