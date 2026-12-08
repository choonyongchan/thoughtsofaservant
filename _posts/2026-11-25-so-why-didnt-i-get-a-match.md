---
title: "So Why Didn't I Get a Match?"
subtitle: "FirstDate can't match everyone, and that isn't a bug. Dealbreakers, crowding out, and what you can do about them."
date: 2026-11-25
category: Algorithms
tags: [Algorithms, Game Theory, Matching, Singapore]
abstract: "A follow-up to \"I Like You More!\". Some FirstDate users get no match, even when the numbers of men and women are balanced. This post shows how dealbreakers erase possible couples, the two ways a person ends up alone, what each of us can do about it, and what the platform could change to match more people."
cover: /assets/images/covers/so-why-didnt-i-get-a-match.jpg
comments: true
---

*This post was proofread with the assistance of AI.*

---

Bob (not his real name) finally got the message from FirstDate: *"We weren't able to find you a suitable match this cycle, and we'd rather wait than suggest someone who may not be right for you."* His colleagues spent the morning comparing date quests. Bob spent it wondering what was wrong with him.

Probably nothing. FirstDate [never promised everyone a match each cycle](https://mothership.sg/2026/10/singapore-govtech-dating-site/), and an empty inbox is not a sign the algorithm broke. In [my last post]({{ '/algorithms/i-like-you-more/' | relative_url }}), everyone found everyone acceptable, so with equal numbers of men and women everybody paired up. Real people have dealbreakers. Each dealbreaker deletes a possible couple before the maths starts. Delete enough, and people go unmatched even at a perfect 50:50 gender ratio.

**Being unmatched usually says more about the shape of the pool than about you.**

## The smoker problem

Take the symmetric scores from last time, where each couple shares one score:

|        | Jia Hui | Nadia |
|--------|---------|-------|
| Darren | 10      | 9     |
| Rohan  | 9       | 1     |

Now add a dealbreaker. Jia Hui has sworn off smokers, and Darren smokes. A platform can handle that in two ways.

**Method 1: match first, then filter.** Gale-Shapley ignores the dealbreaker and pairs Darren–Jia Hui (10) and Rohan–Nadia (1). The filter then cancels Darren–Jia Hui. Two of four people go home empty-handed, and the only surviving couple scores 1.

**Method 2: filter first, then match.** Delete the Darren–Jia Hui pair before the algorithm runs. Gale-Shapley now pairs Darren–Nadia and Rohan–Jia Hui. Everyone is matched, and the total score is 18.

![Method 1 matches Darren with Jia Hui and then cancels them, leaving only Rohan–Nadia with a score of 1. Method 2 removes Darren–Jia Hui first and pairs Darren–Nadia and Rohan–Jia Hui for a total of 18](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/so-why-didnt-i-get-a-match/smoker-two-methods.svg)

Method 1 feels romantic: maths found your soulmate, and fate vetoed him. Look closer, though. Darren was never Jia Hui's best match in any sense that mattered to her. He was a partner computed by pretending she would accept him, and holding him displaced Nadia and Rohan along the way. Method 1 is also unstable by everyone's real preferences. Darren and Nadia both prefer each other to being alone, and so do Rohan and Jia Hui. I believe FirstDate uses Method 2, since filtering first is how the standard theory handles dealbreakers.

**A dealbreaker applied after matching wastes every couple it displaced. Applied before, it costs only the pair it rules out.**

🍽️ _Would you rather the app found your "perfect" match and then told you it was disqualified, or never showed you that person at all?_

## You are a dot, and dealbreakers erase lines

Picture every man as a dot on the left and every woman as a dot on the right. Draw a line between two dots when both find each other acceptable. If either says no (age range, smoking, religion, same agency), the line goes. Each person then proposes only along their own lines, and Gale-Shapley runs unchanged. Mathematicians call this *stable marriage with incomplete lists*, and three results carry over ([Gale & Sotomayor, 1985](https://doi.org/10.1016/0166-218X(85)90074-5)):

1. A stable matching still exists, and Gale-Shapley still finds it quickly.
2. The *rural hospitals theorem* still holds: the same people are unmatched in every stable matching ([Roth, 1986](https://doi.org/10.2307/1913160)). Changing who proposes reshuffles couples. It never rescues anyone.
3. A stable matching always pairs at least half as many couples as the largest possible matching. Two unmatched people who find each other acceptable would simply run off together, so the algorithm can never leave such a pair behind.

That gives exactly two ways to end up alone:

- **Zero lines.** Nobody in the pool is mutually acceptable with you. Either your filters are strict or theirs are.
- **Crowded out.** You have lines, but every person at the other end is matched to someone they prefer to you.

![A graph of four men and four women. Lines join mutually acceptable pairs. Wei Jie is crowded out because both his lines lead to women matched with partners they prefer. Mei Ling has zero lines](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/so-why-didnt-i-get-a-match/two-ways-alone.svg)

**An unmatched person either had no one to match with, or lost every contest they were in.**

🍽️ _If FirstDate told you which of the two applied to you, which would you rather hear?_

## Why it might have been you

Every real-world reason for an empty inbox fits one of those two boxes, or sits outside the algorithm entirely.

### You had too few lines

- **Age ranges that don't overlap.** In stated preferences, men tend to want younger partners and women older ones ([Buss, 1989](https://doi.org/10.1017/S0140525X00023992)). Each of those ranges erases lines at the edges: older women and younger men end up with the fewest mutual matches. [Raising the age cap to 45](https://www.asiaone.com/lifestyle/firstdate-age-limit-raised-45-govtech-government-dating-platform) adds people at exactly those edges.
- **Stacked dealbreakers.** Religion, smoking, diet and children each cut lines, and the cuts multiply. If you set five independent filters and each keeps 70% of the pool, about 17% of the pool survives all five (0.7⁵).
- **The [same-agency rule](https://www.straitstimes.com/singapore/firstdate-will-not-match-public-officers-with-colleagues-from-same-agency-govtech).** It erases every line to your colleagues. The bigger your agency, the more of the pool you lose.
- **No repeats.** If each cycle avoids pairing people who were matched before, your lines thin every month.
- **A compatibility floor.** FirstDate may decline to send matches below some score, which deletes your weakest lines. Nobody outside GovTech knows whether such a floor exists.

![Six illustrative people with their own age and the range of ages they accept. The 23-year-old man and the 40-year-old woman have zero mutual lines; the people in their early thirties have the most](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/so-why-didnt-i-get-a-match/age-lines.svg)

*What you can do:* revisit which filters are true dealbreakers and which are just preferences. Widening an age range by two years or dropping one soft filter adds lines immediately.

### Your lines led to people who were taken

- **Gender imbalance.** When one side is longer, the leftovers come from that side, whoever proposes.
- **Correlated tastes.** If many people rank the same few people highly, each of those few can take only one match. Everyone else cascades down their lists, and the person at the bottom of the cascade gets nothing.
- **A thin pool.** With few people, every line you lose to a competitor hurts more.

*What you can do:* little this cycle. Crowding out is about timing and pool size, so staying in for the next cycle is the main lever. Encouraging friends on the shorter side to sign up also helps.

### Nothing to do with the algorithm

- **Someone said no.** "No match" can also mean your match declined within the 72-hour window. That is a human decision, not a maths result.

**Too few lines is fixed by loosening your filters. Crowding out is fixed by waiting for a bigger pool. Telling them apart matters.**

🍽️ _Which of your filters would you call a dealbreaker on a first date, and which only a preference?_

## Could FirstDate match more people?

In my last post I suggested maximising total compatibility: score each couple and pick the matching with the highest sum (unmatched people score 0). With dealbreakers this still works. The best-scoring stable matching can be found efficiently, through linear programming ([Vande Vate, 1989](https://doi.org/10.1016/0167-6377(89)90041-2); [Rothblum, 1992](https://doi.org/10.1007/BF01586041)) or through "rotations" ([Irving et al., 1987](https://doi.org/10.1145/28869.28871)).

There is a catch, and it is the rural hospitals theorem again. Every stable matching leaves the same people single, so maximising scores only reshuffles couples. It cannot add one more.

To match more people, the platform has to give up some stability and *satisfice*: accept a good-enough answer instead of the best one ([Simon, 1956](https://doi.org/10.1037/h0042769)). Two options:

1. **Popular matchings.** No other matching would win a majority vote of the people affected. The largest popular matching can pair more people than any stable one, and it always reaches at least two-thirds of the largest possible matching ([Huang & Kavitha, 2013](https://doi.org/10.1016/j.ic.2012.10.012); [Kavitha, 2014](https://doi.org/10.1137/120902562)).
2. **Maximum matching.** Pair as many couples as possible ([Hopcroft & Karp, 1973](https://doi.org/10.1137/0202019)), and accept that some pairs would rather swap.

![Worst-case share of the most couples possible: any stable matching at least 50%, the largest popular matching at least 67%, a maximum matching 100%. More couples come at the cost of stability](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/so-why-didnt-i-get-a-match/guaranteed-share.svg)

**Within stability, nobody extra gets matched. To match more people, someone has to accept a partner they would trade.**

🍽️ _Would you accept a match knowing there is someone else you both prefer, if the alternative was nobody?_

## I love him, I love him not

Real people don't always have a strict ranking. Two great options can leave you torn, and that indecision turns out to be useful.

Darren accepts only Jia Hui. Rohan accepts both women and genuinely can't choose. Jia Hui likes Darren and Rohan equally.

Break the ties badly and Rohan goes to Jia Hui. Darren and Nadia are left alone: one couple. Break them well and you get Darren–Jia Hui and Rohan–Nadia: two couples. Both outcomes are *weakly stable*, because no pair strictly prefers each other.

![Ties broken badly pair Rohan with Jia Hui and leave Darren and Nadia alone. Ties broken well pair Darren with Jia Hui and Rohan with Nadia, so everyone is matched](https://raw.githubusercontent.com/choonyongchan/thoughtsofaservant/refs/heads/main/assets/images/posts/so-why-didnt-i-get-a-match/ties-good-vs-bad.svg)

Now give Rohan a 0.01-point preference for Jia Hui and Jia Hui a 0.01-point preference for Rohan. They become each other's top choice, and the only stable outcome is one couple. A rounding error costs Darren and Nadia their date.

Ambivalence helps, but only if the algorithm uses it well. Finding the largest weakly stable matching is NP-hard ([Manlove et al., 2002](https://doi.org/10.1016/S0304-3975(01)00206-7)), although fast algorithms get within a factor of 3/2 ([McDermid, 2009](https://doi.org/10.1007/978-3-642-02927-1_57)). At a pilot's scale, an integer programming solver could probably find the exact answer. A platform could also treat scores of 87 and 86 as a tie on purpose, which creates more room to match people.

**Near-ties are free extra matches, and false precision throws them away.**

🍽️ _Is your #1 really better than your #2, or is it just the order you happened to answer in?_

## It's not you, it's the graph

You are a dot with lines to everyone who would accept you and whom you would accept. Having zero lines and losing every contest feel the same in your inbox, but they call for opposite fixes. Zero lines means loosening a filter. Being crowded out means waiting for a thicker pool. FirstDate could tell each unmatched user which case applies to them. That one bit of feedback would do more for Bob than any consolation message.

🍽️ _Which of your dealbreakers would you drop if you knew it was the only reason you had no match this month?_

*Cover image: [Empty park bench at dusk](https://commons.wikimedia.org/wiki/File:Empty_park_bench_at_dusk_(Unsplash).jpg) by Scott Van Daalen, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), cropped.*
