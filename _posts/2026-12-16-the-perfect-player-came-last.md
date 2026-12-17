---
title: "3 Perfect AIs Played a Children's Game. Only One Taught Me What Winning Meant."
subtitle: "Same five cards, three computer players, all playing perfectly. The one chasing the perfect answer hit the jackpot most often, and still lose in 51 of 52 settings. The reason is the hardest problem in Classical AI."
date: 2026-12-16
category: Algorithms
tags: [Algorithms, Dynamic Programming, Markov Decision Process, Game Theory, Probability]
abstract: "A primary school game: the Game Master draws digit cards one at a time and everyone places each card in a number before the next is called. I lost three rounds with the same cards as everyone else, so I built three computer players that differ only in what they reward. Solving the game exactly as a Markov decision process (MDP), then scoring the players two ways, in competitive play and against the perfect answer, shows the perfectionist hitting the perfect answer most often and still losing to the player who simply plays for the biggest number. Choosing the reward, and the scoreboard, is harder than optimising it. Includes a game where you can test yourself against the best possible answer."
cover: /assets/images/covers/the-perfect-player-came-last-blackjack-ai.jpg
comments: true
math: true
---

*This post was proofread with the assistance of AI.*

---

Seven.

I put it in the ten thousands place. Seven is a big digit, and big digits go up front. Then the Game Master called nine, and the best slot left for it was the thousands.

Everyone heard the same five cards and held the same five digits. A ten-year-old still built a bigger number than mine.

I lost the next two rounds too, so I went home and built three computer players: Perry, Matthew, and Brandon. All three play perfectly. They just disagree about what perfect means. Perry defines "perfect" as the best possible order of his cards, and in all 52 versions of the game I tested, he hit that perfect order more often than either rival. Surprisingly, Perry won the rest only once... Turns out, the winner never tried to be perfect at all.

Why the perfect player loses is the most useful thing a primary school game has taught me about Classical AI.

## A game that fits on one card

This was the same volunteer training as [the Addition and Subtraction game]({{ '/algorithms/i-lost-to-a-childrens-card-game/' | relative_url }}). I came back from the restroom to a fresh set of UNO cards. "It will be fun, trust me." I trusted them again.

![Five empty slots from ten thousands to ones. The Game Master holds a 7 and the player must choose a slot now](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/rules.svg)

The Game Master holds ten cards, 0 to 9. He draws one, announces it, and every player writes it into any empty slot of their choice straight away. No take-backs, and drawn cards stay out of the deck. He also sets the goal: largest, smallest, or largest even. (In this article, I add divisible by 4 and by 8). A number that breaks the goal, like an odd number when the goal is "even", is invalid and automatically loses.

We played largest, smallest and largest even. Each time, somebody beat me with exactly my digits. 

## Your turn

Play a few rounds before reading on. You are scored against the best valid number your cards could have made, had you known the order in advance: how often you hit it, and how far short you land on average. Remember both; they will disagree later. *Change the game* unlocks harder goals, more digits, and a deck where cards go back.

<div id="digits-game" class="addsub"></div>
<script src="{{ '/assets/js/digits-game.js' | relative_url }}" defer></script>

The card that hurts most is usually one that looked big when it arrived.

## Three players, one card

The obvious strategy: try the card in every slot, imagine every card(s) that could come next, and pick the slot that does best on average. But best by what score? I built one player per answer. Their names are clues: Perry for perfect, Matthew for the mean, Brandon for beat.

**Perry** asks: *are my digits in the best possible order?* He scores 1 if yes and 0 if not. To Perry, 89 from an 8 and a 9 is worth exactly as much as an invalid number: nothing.

**Matthew** asks: *how big is my number, on average?* He scores the number itself. An invalid number scores −1, below every valid one.

**Brandon** asks: *did I beat my rival?* He scores his chance of winning, with a tie counting half, and will accept a lower average to raise it.

Shrink the game to two slots and deal them a 5:

![With a first card of 5, Perry and Matthew choose the tens slot and Brandon chooses the ones slot](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/card-five.svg)

Perry picks tens. The order is perfect if the next card is smaller, and 5 of the 9 cards left are: a 56% chance, against 44% for the ones slot.

Matthew also picks tens, for a different reason. A 5 in front gives 50 to 59, averaging about 54.4. A 5 in the ones place gives 05 to 95, averaging about 49.4.

Brandon picks ones. Tens would pin him in the 50s, where a typical rival lands; the ones place leaves him tiny or huge, and that split beats a middling rival slightly more often.

Same card, same board, two different moves. Only the score changed.

## The game is a Markov decision process

Turns out, all three players fit one structure, a [Markov decision process](https://en.wikipedia.org/wiki/Markov_decision_process) (MDP): you act, chance acts, you repeat, and you collect a reward. "Markov" means the future depends only on where you are now: here, the board plus the card just called.

![The MDP loop: state, action, chance, next state, with the reward paid when the board is full](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/mdp-loop.svg)

The players differ only in the red box, the reward. That box is this post's whole thesis.

Unroll the loop into a tree. At triangles you choose, so take the best branch. At circles the deck chooses, so average over the cards that could come:

![An expectimax tree for the two-slot game. Both Perry and Matthew back up their values and choose tens](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/expectimax-tree.svg)

This is *expectimax* ([Michie, 1966](https://doi.org/10.1016/B978-0-08-011356-2.50011-2)). As one line, it is Bellman's 1957 equation:

$$V(s) = \max_{a \in A(s)} \sum_{s'} P_a(s, s') \big[ R_a(s, s') + V(s') \big]$$

Read it from the inside out: for each empty slot $a$, average over every next state $s'$ the deck could produce, then take the best. $V(s)$ is how good a position is, and the reward $R$ is paid only when the board is full. So the solver starts at full boards and works backwards: [dynamic programming](https://www.geeksforgeeks.org/competitive-programming/dynamic-programming/), the checklist trick from [the last post]({{ '/algorithms/i-lost-to-a-childrens-card-game/' | relative_url }}). (The formal version is in [appendix A1](#a1-the-formal-mdp).)

Dynamic programming is why the game can be solved at all. Different games reach the same board: a 7 then a 9 can end up in the same two slots as a 9 then a 7. Plain tree search re-solves that board every time; dynamic programming solves it once and remembers. At five slots, that is 63,591 boards instead of 3.6 million possible games, and Python finishes in seconds. At nine slots, it is 58.9 million boards instead of 1.3 trillion games, which needed the low-level C.

<details markdown="1">
<summary>The whole solver in about 35 lines of Python</summary>

```python
from functools import cache

def matthew(board):
    """Matthew scores the number itself."""
    return int(board)

def perry(board):
    """Perry scores 1 if the digits are in the best order, else 0."""
    best_order = "".join(sorted(board, reverse=True))
    return 1 if board == best_order else 0

def place(board, card, slot):
    """Write the card into one slot, e.g. place("__", "5", 0) gives "5_"."""
    return board[:slot] + card + board[slot + 1:]

@cache                              # dynamic programming: remember every board we solve
def value(board, score):
    """The average final score from this board, if we play every card perfectly."""
    if "_" not in board:            # the board is full: the game is over
        return score(board)
    deck = [card for card in "0123456789" if card not in board]
    total = 0
    for card in deck:               # chance: any card left in the deck could come next
        slot = best_slot(board, card, score)
        total += value(place(board, card, slot), score)
    return total / len(deck)

def best_slot(board, card, score):
    """Choice: try the card in every empty slot and keep the best one."""
    best, best_value = None, float("-inf")
    for slot in range(len(board)):
        if board[slot] == "_":
            v = value(place(board, card, slot), score)
            if v > best_value:      # ">" keeps the first slot on a tie: the most significant one
                best, best_value = slot, v
    return best

print(value("___", matthew))          # 715.375: Matthew's average three-digit number
print(value("___", perry))            # 0.5806: Perry's chance of a perfect order
print(best_slot("__", "5", perry))    # 0: with two slots, Perry puts the 5 in the tens
```

`value` is the circle in the tree and `best_slot` is the triangle. The cache remembers each board together with the player's score function, so Perry's and Matthew's answers never mix. Delete the `@cache` line and the answers stay the same, but every board is solved again each time a game reaches it. This version covers "largest" without replacement; the other goals only change the score function and the deck.

</details>

Brandon's rival adapts to him in turn, which makes his problem game theory; see [appendix A2](#a2-brandon-and-fictitious-play).

## Some moves you can prove

Some rules I could prove by hand, with the *exchange argument*: take any plan that breaks the rule, swap two digits, and show the result is never worse, whatever cards come next.

![Swapping the 9 and the 7 turns 74,920 into 94,720. The swap only moves a bigger digit up, so it is never worse](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/exchange.svg)

A bigger valid number never hurts any player, so these rules hold for all three:

1. The last card is forced.
2. On "largest", a card bigger than every card left in the deck goes in the top empty slot. My opening 7 failed: the 8 and 9 were still out. On "largest even" this holds only for odd cards; a big even card may be needed in the ones slot.
3. On "even", never put an odd digit in the ones slot unless you have to.
4. On "largest even", an even card no bigger than any even card left in the deck (the 0, say) goes straight into the ones slot.

On "divisible by 4" or "by 8", a swap can break divisibility, so the argument proves nothing. Every other decision is the solver's job.

## The perfect player came last

I ran two experiments over 52 settings (number of digits, replacement or not, goal), going through every possible order of the cards.

**Competitive play** is the classroom. Two players share a deck, and the bigger valid number wins. A player's score is his average result against both rivals, with a draw counting half.

**Perfect play** is the game you played earlier: each number against the best valid arrangement of the cards drawn. The *perfect rate* is how often a player hits it; the *shortfall* is how far below it he lands on average, as a percentage. An invalid number is 100% short.

![In competitive play, Matthew is best in 39 of 52 settings and Perry in 1. In perfect play, Perry has the best perfect rate in all 52, yet the largest average shortfall](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/scoreboard.svg)

Each player tops the scoreboard his reward was built for: Matthew wins competitive play in 39 settings, Brandon in 12 and Perry in 1. Perry has the best perfect rate in all 52, yet the worst shortfall: he lands furthest from the very answer he chases. Matthew has the smallest shortfall in 50.

The reason is how Perry misses. An imperfect number is as worthless to him as an invalid one, so he never protects a near-miss. On "divisible by 8" with eight digits and no replacement, Perry is perfect 25% of the time, but 40% of his numbers are invalid, leaving him 46% short on average. Matthew is perfect 0.6% of the time and only 8.5% short.

That same habit wins Matthew the classroom. On a shared deck, both players hold the same digits, so the bigger number always has the smaller shortfall. Matthew beats Perry in 46 of the 49 settings that were not effectively a tie.

Brandon has the right goal but a wrong picture of the world: he assumes his rival's cards are separate from his own. His gambles on "largest" backfire; on the divisibility goals, where invalid loses outright, his caution often wins.

Perry's one win is a photo finish: 51.7% to Matthew's 51.5% on three-digit "largest". His real comeback is nine-digit "divisible by 8" without replacement, where one unseen card makes "perfect order" and "biggest valid number" nearly the same goal. He beats both rivals one-on-one there, yet finishes second: Brandon beats Matthew far harder (62% to 31%) and tops the average. When Perry's reward matches the real rule, he plays it well.

## How hard is the game?

A forgiving game produces lots of draws.

![Without replacement the draw rate falls to 6% at 8 digits, then rises to 100% at 10. With replacement it falls steadily to 12% at 8 digits](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/the-perfect-player-came-last/difficulty.svg)

Without replacement, difficulty is a U-shape, peaking at seven or eight digits. Then card counting takes over: at ten digits every card's rank is known on arrival, so every game is a draw. With replacement, every card is a fresh surprise, so the game only gets harder.

Bigger games also pull the two scoreboards apart. On "divisible by 8" without replacement, Matthew's perfect rate falls from 44% at three digits to 1% at nine, yet his shortfall falls too, from 52% to 3.8%. More cards give more ways to make the last three digits divisible by 8, so his invalid numbers vanish, and each extra digit makes a near-miss cheaper. Bigger games are harder to get exactly right and easier to get nearly right.

## How to win the next round

Play like Matthew: make the number as big as you can on average, and never risk an invalid one. Use the proven rules. Play like Perry only if a prize goes to the exact perfect number. Gamble like Brandon only when your rivals' cards are separate from yours.

## Discussion: What the ten-year-old knew

The ten-year-old who beat me was not solving a Markov decision process. They were playing for a big number, which is to say, playing like Matthew. They chose the right score without thinking, and that is what I got wrong.

Randomness is where the cost hides. Without chance, this game is a sort. One unknown card per turn turns it into billions of boards. Life deals cards the same way. Make the best move with what you know, and forgive yourself for not seeing the next card.

Choosing the reward is harder than optimising it. Perry ran the same flawless algorithm as Matthew and still lost, because he optimised the wrong score. [Amodei and colleagues](https://arxiv.org/abs/1606.06565) name a wrong objective as a root cause of AI accidents, and [DeepMind's catalogue of specification gaming](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/) collects about 60 systems that did what they were told and missed what was meant. In one, a robot rewarded for raising a red block's bottom face flips the block instead of stacking it. As optimisers get stronger, the bottleneck moves to us: writing down what we want, and describing the world honestly.

The scoreboard is a second choice. Judge Perry by exact hits and he is a genius; judge him by distance and he is reckless. Once exact hits became his target, they stopped telling us how well he played. That is [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law). Choose the reward and the scoreboard deliberately, and report more than one number.

Is it easier to understand a problem than to solve it? Our everyday intuition tells us what Maths has struggled to prove. The rules of this game fit on a card a ten-year-old can read. Solving them took C, 20 minutes of computing and 5 GB of memory, and nine digits with replacement is still unsolved.

🍽️ _In a room of thirty players instead of one rival, does Brandon's gamble start paying off?_

🍽️ _Which goal in your own life are you scoring like Perry: chasing a perfect result that nobody is grading?_

🍽️ _Could a smarter state design solve nine and ten digits with replacement? I would love to see the cheat sheet._

---

# Appendix

## A1. The formal MDP

The game is a finite-horizon MDP, a 4-tuple $(S, A, P_a, R_a)$, in the notation of [Puterman's textbook](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470316887).

- States $S$: $s = (\text{board}, c)$, which digits sit in which slots, plus the card $c$ just called. The board also tells you the deck: every card not on the board and not in hand. The game starts at $s_0 = (\text{empty board}, \text{first card})$ and ends when all $n$ slots are full. The final board is the number $x$.
- Actions $A(s)$: the empty slots. Action $a$ means "put $c$ in slot $a$".
- Transitions $P_a(s, s') = \Pr(s_{t+1} = s' \mid s_t = s, a_t = a)$. Placing the card is deterministic; the randomness is the next card, drawn uniformly from the $k$ cards left, so $P_a(s, s') = 1/k$ for each of them (1/10 with replacement).
- Reward $R_a(s, s') = u(x)$ if $s'$ is terminal, else 0, where
  - Perry: $u(x) = 1$ if $x$ is the best valid arrangement of his own digits, else 0;
  - Matthew: $u(x) = x$, or $-1$ if $x$ is invalid;
  - Brandon: $u(x) = \Pr(Y < x) + \tfrac{1}{2}\Pr(Y = x)$, where $Y$ is the rival's final number.

A policy $\pi(s)$ is a complete rulebook: for every board and card, a slot. Each player picks the policy that maximises $\mathbb{E}\big[\sum_{t=0}^{n-1} \gamma^t R_{a_t}(s_t, s_{t+1})\big]$ with $\gamma = 1$. Discounting would change nothing anyway: the only reward arrives when the board is full. The optimal policy is the argmax in the Bellman equation:

$$\pi(s) = \arg\max_{a \in A(s)} \sum_{s'} P_a(s, s') \big[ R_a(s, s') + V(s') \big], \qquad V(\text{terminal}) = 0$$

One detail: in the textbook MDP, chance happens after the action. In this game the card is revealed before you act, so it goes into the state, which keeps the textbook form intact.

## A2. Brandon and fictitious play

Against a fixed rival, Brandon's problem is an ordinary MDP. Against a rival who also adapts, it is a two-player zero-sum game: one player's win is the other's loss. Its solution is a [Nash equilibrium](https://www.pnas.org/doi/10.1073/pnas.36.1.48), which for zero-sum games is the minimax strategy of [von Neumann (1928)](https://doi.org/10.1007/BF01448847). The simplest method, best-response dynamics (solve against the rival, make the result the new rival, repeat), cycled forever at five digits on "largest". That suggests the equilibrium mixes between moves.

Fictitious play, which George Brown proposed in 1951, fixes the cycle by averaging. Brandon's rival model starts as Matthew's distribution of final numbers. Each round, Brandon best-responds to the model, and the model becomes the average of itself and Brandon's new distribution. I ran 6 rounds (4 for eight digits and above, where the model was still shifting slightly). [Julia Robinson (1951)](https://doi.org/10.2307/1969530) proved that fictitious play converges in zero-sum games, but only in the limit. Six rounds give an approximate equilibrium, not an exact one.

The model's weak spot is the one the results expose. It treats the rival's final number as independent of Brandon's cards, while in class both players share the deck.

## A3. Stretching the game

Each change touches a different part of the MDP:

| Change | Part of the MDP | Effect |
|---|---|---|
| More digits | $S$ | Boards grow fast (table in A4); difficulty follows the U-shape |
| Replacement | $P_a$ | Every card has probability 1/10; the deck drops out of the state; repeated digits appear; 10 digits is no longer trivial |
| New goal | $R_a$ | "Best" now means best *valid*; invalid scores must be defined |

For "largest divisible by $d$", the divisor decides which slots matter:

| $d$ | What decides validity | Effect on play |
|---|---|---|
| 2, 5, 10 | The ones digit | Guard the ones slot |
| 4, 8 | The last 2 or 3 digits | Guard several slots |
| 3, 9 | The digit sum, which placement cannot change | Placement cannot change validity; it is luck |
| 11 | The alternating digit sum | Hardest: placement becomes a subset-sum problem |

## A4. How the numbers were computed

The solver (compiled with `gcc -O3`) runs exact expectimax over every board, with ties going to the most significant slot. To score a matchup, it goes through every possible card sequence once when there are at most $10^8$ of them. Larger settings would fall back to Monte Carlo simulation of 100,000 sequences, but no computed setting needed it. Self-play on a shared deck is always a draw, so only matchups between different players are reported. For the comparison against the perfect answer, rounds where no valid arrangement exists are left out. An independent Python solver reproduced every competitive-play figure, and it gives the same values for Perry's perfect rate at three digits (0.5806) and Matthew's average (715.375 at three digits, 82,655.46 at five). Perry's measured perfect rate also equals the probability his own solver predicts.

| Digits | Boards, no replacement | Boards, with replacement |
|---|---|---|
| 5 | 63,591 | 161,051 |
| 7 | 2.5 million | 19.5 million |
| 8 | 13.0 million | 214 million |
| 9 | 58.9 million | 2.4 billion (not solved) |
| 10 | 234.7 million (not needed) | 25.9 billion (not solved) |

All runs together took about 20 minutes; the eight-digit runs with replacement needed about 5 GB of memory.

## A5. Both scoreboards in numbers

| | Competitive play | Perfect play |
|---|---|---|
| Question | Did I beat my rival? | How close did I get to the best possible? |
| Benchmark | Another player | The best arrangement in hindsight |
| Luck | Mostly cancels: both players get the same cards | Stays: some draws are simply harder |
| A big miss | Costs one round | Shows up in full in the average |

| Average over 52 settings | Perry | Matthew | Brandon |
|---|---|---|---|
| Perfect rate | **32.8%** | 21.9% | 23.7% |
| Within 1% of perfect | 43.8% | 45.0% | **49.3%** |
| Shortfall | 33.2% | **15.8%** | 20.4% |
| Invalid rate | 26.6% | **13.0%** | 13.8% |

| Average shortfall by goal | Perry | Matthew | Brandon |
|---|---|---|---|
| Largest | 14.1% | **6.9%** | 12.2% |
| Largest even | 24.0% | **8.4%** | 13.3% |
| Divisible by 4 | 40.1% | **15.9%** | 20.2% |
| Divisible by 8 | 54.7% | **32.1%** | 35.9% |

With more digits on "largest" without replacement, Perry's perfect rate traces the U-shape (58%, 34%, 26%, 40% at 3, 5, 7, 9 digits) while Matthew's shortfall only falls (8.9%, 7.4%, 5.2%, 3.3%). With replacement, Matthew's shortfall stays around 6 to 9%. For plain "largest", Matthew's best policy settles into fixed cutoffs that depend only on how many slots are left, a shape [Derman, Lieberman and Ross](https://doi.org/10.1287/mnsc.18.7.349) proved in 1972 for assigning workers to jobs as they arrive.

Stricter goals hurt everyone, mostly through invalid numbers. At three digits, "divisible by 8" leaves 71 to 74% of everyone's numbers invalid, largely because in 47% of rounds no arrangement of the three cards is divisible by 8 at all. Those impossible rounds count in the invalid rate but are left out of the shortfall.

## A6. References

* Bellman, R. (1957). *Dynamic Programming.* Princeton University Press. The Bellman equation.
* Michie, D. (1966). [*Game-Playing and Game-Learning Automata.*](https://doi.org/10.1016/B978-0-08-011356-2.50011-2) In Fox, L. (ed.), *Advances in Programming and Non-Numerical Computation*, Pergamon. Search trees with chance nodes.
* Puterman, M. L. (1994). [*Markov Decision Processes: Discrete Stochastic Dynamic Programming.*](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470316887) Wiley.
* von Neumann, J. (1928). [*Zur Theorie der Gesellschaftsspiele.*](https://doi.org/10.1007/BF01448847) Mathematische Annalen. The minimax theorem.
* Nash, J. F. (1950). [*Equilibrium Points in n-Person Games.*](https://www.pnas.org/doi/10.1073/pnas.36.1.48) PNAS.
* Brown, G. W. (1951). *Iterative Solution of Games by Fictitious Play.* In Koopmans, T. C. (ed.), *Activity Analysis of Production and Allocation*, Wiley.
* Robinson, J. (1951). [*An Iterative Method of Solving a Game.*](https://doi.org/10.2307/1969530) Annals of Mathematics.
* Derman, C., Lieberman, G. J. and Ross, S. M. (1972). [*A Sequential Stochastic Assignment Problem.*](https://doi.org/10.1287/mnsc.18.7.349) Management Science.
* Amodei, D. et al. (2016). [*Concrete Problems in AI Safety.*](https://arxiv.org/abs/1606.06565) arXiv:1606.06565.
* Goodhart, C. A. E. (1975). *Problems of Monetary Management: The U.K. Experience.* Papers in Monetary Economics, Reserve Bank of Australia.
* Krakovna, V. et al. (2020). [*Specification Gaming: The Flip Side of AI Ingenuity.*](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/) DeepMind blog.

The game's source is [`assets/js/digits-game.js`](https://github.com/choonyongchan/thoughtsofaservant/blob/main/assets/js/digits-game.js) in this blog's repository.

*Cover image: [Robots playing blackjack](https://www.casino.org/news/wp-content/uploads/2026/09/Blackjack-AI.jpg) via [Casino.org](https://www.casino.org/news/).*
