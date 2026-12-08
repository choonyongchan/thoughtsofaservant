Title: I can’t do Primary School Maths! Well, even a machine can’t

Subtitle: A simple Addition and Subtraction Game become really complex when the game conditions are loosened. This story explores how to iteratively and logically deal with complex problems.

Cover Photo: Uno Cards with 3 numbers.

 Intro: “For Icebreakers today, let us play a simple Math Game”. I should have known that it was my sign to leave. I mean I was attending a volunteer’s Math coaching session for primary school students, surely the Math Game would be simple solve? Well, I forgot that knowing the problem is simplier than knowing the solution. I was humbled by Primary School maths and I will give you, my reader, the same experience too.

From a deck of 10 UNO cards, from 0 to 9, draw out 1 card. This will be your target number. Then draw out 3 more cards. This will be your action numbers. Using this 3 action numbers, use addition and subtraction to reach as close as possible to the target number. The person with the closest gap between their number and the target number wins. Use all numbers.

For example, given the action numbers 2,5,9, and target number 5, use + - with the action numbers, to get a number as close to the target number 5 as possible. 

Try it out on paper! For me, I got 9-5+2, which gives me 6, 1 point away from 5. 

How do I know this is the best I can do? Also, is there a systematic way for finding the answer short of brute force?

I shudder at the abominable thought. 

Level 1: 3 digits, 1 target, + - operations only.

The rudimentary method that everyone, including my children, would do is to brute force the search. This approach is laughable until it solves faster than you can laugh.

With 2 operations and 3 numbers, there are only 2^3 - 1= 7 distinct outcomes for this number (except -a-b-c). That is very solvable using a brute force approach. The time complexity of the brute force solution is plenty good enough at O(1).

Here let me introduce you to the number bond, which is a tree expression of the mathmatical statement. 

(Add an example of the expression tree)

Level 2: 3 digits, 1 target, + - * / divider only

Things get complicated with * and /, especially since these two operators can greatly increase and decrease your numbers. Also, we will have to deal with the edge cases like division by zero, fractions and negatives 

Nevertheless, with 4 operators and 3 numbers, there are only 192 outcomes for this search. Also highly solveable with brute force at O(1) constatn time.

Level 3: n digits, 1 target, + - only

Oh no, now there are arbitrarily many numbers! If I use the brute force method, by slotting + - randomly in the gaps, then I will need to consider O(2^n) different combination of numbers! 

Turns out we can model this solution into a related problem: Subset Sum! Our variant of Subset Sum is a simple problem that finds a subset of numbers which sum is as close as possible to a target number.

Wait, how does that work?

- Subset Sum: A Knapsack Perspective
    
    Picture each digit as a coin with that value written on it. There are two piles: plus pile and minus pile. All the coins start in a plus pile.
    
    e.g. digit_{1} + digit_{2} + digit_{3} + …  + … + … 
    
    To make an expression, you move some coins into the minus pile. If I move digit_{2} into the minus pile, I get
    
    e.g. digit_{1} - digit_{2} + digit_{3} + … + … + …
    
    Let S be the total of all coins. 
    Let P be the total of all coins in the minus pile. 
    Then, my answer = (plus pile) - (minus pile) = (S-P) - P = S-2P
    
    Since addition and subtraction are commutative, we never have to think about orderings or brackets (unless all numbers are in the minus pile, which is not possible but is fortunately a singular edge case). The only question is which coins go into the minus pile.
    
    To hit target T, you want S - 2P = T, so find a group of coins in the minus pile such that its total P is as close as possible to (S - T) / 2.
    
    That is a Subset Sum problem, a narrower version of a Knapsack Problem!
    
    Here is an example:
    
    Given 4 numbers 2,3,5,7 and the target 3.
    
    S = 17, then P = (17-3)/2 = 7
    
    The group of coins {7} works. That is 2+3+5-7 = 3
    
    The group {2,5} also works: That is 3+7-2-5 = 3 (note the first digit cannot be minus)
    
    Why digits make it fast?
    
    1. The group of coins have limited value. Every coin is at most 9, so P ≤ 9n. We can keep a checklist from 0 to 9n that records whether each weight is reachable. That is O(n) memory.
    2. There are only 10 kinds of coin. I do not need n separate steps. Count your coins (e.g. 5 2s, 2 7s…) and process each kind in one sweep across the checklist. That’s bounded knapsack: few item types, each with a limited count. 
    
    10 coin types x one sweep of 9n boxes = O(n) in total.
    
    For the curious:
    
    The naive way to add "up to c coins of value d" costs O(c) per box. Instead, split the boxes into d groups by their remainder mod d, so each group is spaced d apart. Within a group, the question becomes: "is any of the last c boxes in this group already reachable?" A running count over a sliding window of width c answers that in O(1) per box. So each coin type costs O(9n), not O(9n × c).
    
    Finally, scan the checklist for the reachable P that makes |S-2P-T| smallest.
    

Level 4: n integers, + - only.

Subset Sum was used in Level 3. Since it was using digits of 10 numbers, there is an upper bound, thus a polynomial Dynamic Programming (DP) method can be used. 

We could use it in Level 4 isn’t it? Unfortunately, the change with having a bigger number is that the value is not bounded to 0-9 and could be arbitarily large. Without the optimisation that digits bring, Subset Sum is NP-hard. 

If we use Subset Sum, the difficulty depends on the distance between the largest and smallest number. If the distance is 10, we only need 10 boxes for our DP checklist. If the distance is 1,000,000, our DP checklist has exploded in size. Thus, Subset Sum has pseudo-polynomial DP solution, since the order of magnitude can be arbitarily large.

Fortunately, we can use some tricks here

- Rainbow Tables: Meet In The Middle
    
    It is Christmas soon. You have a $20 Starbucks gift card. You insist on buying 1 drink item and 1 pastry item. You are at the biggest Starbucks store in Singapore: at Jewel Changi Airport with 1,000 pastry items and 1,000 drink items (or so it seems to me haha). You want to maximise the $20 Starbucks gift card by all means.
    
    One solution is to try every drink item and pastry item. That is 1,000 x 1,000 = 1 million pairs.
    
    The Meet In the Middle solution is simpler. Note down all drink prices on OneNote. Then for each food item, ask “what’s left after getting this food”, and look that amount up in the drinks’ sorted list using CTRL+F, which gives you an instant answer. That’s 1,000 food lookups of about 1 drink step each! 
    
    So you never try all the pairs, each half does its own work, and the two meet at the target.
    
    Similar to our game, instead of exponentially expanding the search space to find the target number, meet in the middle.
    
    Split the numbers into a left half and a right half. Your answer is left sum + right sum, and you want it close to target number.
    
    Here is an example:
    
    Given the numbers 8,3,6,5, and target 10, I split {8,3} and {6,5}
    
    Using the operators + - on {8,3}, I get the left sum: 11, 5, -5, 11
    
    Using the operators + - on {6,5}, I get the right sum -11,-1,1,11
    
    Now I go through the left sum and ask what’s need from B.
    
    1. My target is 10, left sum is 11, does right sum has -1 ⇒ Yes! Exact hit
    
    So the answer is 8+3-6+5 = 10.
    
    In the grand scheme of things, meet in the middle is worth it because it shrinks the search space exponential
    
    Brute force takes O(2^n) while meet in the middle takes O(2 * 2^(n/2))
    
    For n = 20, brute force takes 1 million explorations, while MITM takes 2,000
    
    For n = 40, brute force takes 1.1 trillion explorations, while MITM takes 2 million.
    
    That’s hours of computing reduces to well under a second, It’s still exponential, but the exponent is halved.
    
    (generate a picture of before. 
    
    the start point with an exponential expansion explosion to the right, where target is one point in the trumpet. whereas MITM is where the start point and target are two expansion meeting in the middle, making for much smaller exponential expansion)
    
- Fully-polynomial time approximation scheme (FPTAS)
    
    Like many things in life, impatient humans satisfice: we are ok with good enough.
    
    In the exact case, the possible value doubles with every number we add (because we take either + or -). FPTAS keeps that list short by throwing away near-duplicates, and the error this causes stays below a limit you choose.
    
    Remember the question is which numbers go in the minus pile. You want a total value P as close as possible to the target weight, which is (S-T)/2.
    
    The exact method keeps a ist of every reachable bag weight. With big arbitrary numbers, that list can grow to 2^n entries. That’s the explosion.
    
    The idea: “close enough is the same”
    
    Imagine a price list where 100, 101, and 102 all appear. If you only care about being within a few perent, you just need 1 of them. So after adding each number:
    
    1. Merge the new number into the old list 
    2. Cap: Throw away all value above (S-T). Any weight past (S-T) is father from the target weight than the empty minus pile. So it can never win. This is the easy win we can get hold of.
    3. Trim: Sort the list, then iterate through the list. Keep a weight only if it is more than (1+/delta) times the last value you iterated. Drop the rest as “duplicates”. /delta is set to /epilson/2n, so the small errors across n rounds add up to at most about /epilson.
    4. At the end, pick the kept P closest to the target number.
    
    Small example: 8.3,6,5, target 10.
    
    S=22, so (S-T)/2=6, and the cap is 12. To make the trimming visible, I’ll use an exaggerated /delta of 20%. Real runs use something like 0.01%.
    
    1. Add 8. List: {0,8}. Trimmed: {0,8}
    2. Add 3: List {0,3,8,11}. Trimmed: {0,3,8,11}
    3. Add 6: List {0,3,6,8,9,11}. Trimmed: {0,3,6,8,11}. (9 is within 20% of 8)
    4. Add 5: List {0,3,5,6,8,11}. Trimmed: {0,3,5,8,11}. (6 is within 20% of 5)
    
    Closest kept to (S-T)/2 = 6 is 5. So the answer is 22 - 10 = 12, 2 off the target. Unfortunately, there was an exact answer which got trimmed away because 5 was “close enough”.
    
    That’s the trade-off: a bounded shorted list, and an answer that’s guaranteed close but not guaranteed exact.
    
    The guarantee: Trimming always keeps a slightly smaller stand-in for each dropped weight, so the true best P* has a kep neighbour within a factor /epilson below it. Thus, the final distance is at most “best possible distance + 2 /epsilon Q”
    
    So the rror is a tiny fraction of the target’s size, whcihever side the true value was on. As covered earlier, I cannot promise “within /epsilon of the best distance”, because that would solve the exact-hit qusetion, which is NP-hard.
    
    Why it is “fully polynomial”: The trimmed list holds about (n//epsilon)xlog((S-T)/2) weights. The exact checklist depended on the size of (S-T)/2. This method depends on the number of digits in (S-T)/2. Total time is about O(n^2 log (S-T)/2 / /epsilon), which is polynominal in n, in 1/ /epsilon, and in the number of bits in the input.
    

Level 4: n integers, + - * / 

Thought this was over? The subset DP is about 3^n splits, and the value sets significantly explode.

Approximation guarantees break down because multiplication magnifies approximation error. 

- Cancellation Story: The collapse of approximation guarantees
    
    Approximation works by blurring numbers slightly. Subtraction can cancel almost everything except the blur, and multiplication then blows that blur up.
    
    With + and -, the rounding error is constant and adition positives never makes a relative error bigger.
    
    Example: numbers 27,37,50, and 49 949 and target 1
    
    The answer is 27 * 37 * 50 - 49 949 = 1
    
    Imagine there is approximation in play
    
    27 * 37 = 999, which rounds up to 1000
    
    1000 * 50 - 49 949 = 51
    
    This makes an error of 50, when there is in fact an exact solution
    

There are some ways to tackle such a huge search space.

Since we know our target, and we can calculate how far we are to our target at any state, we can use Informed Search Algorithms. 

These include Best-First search, A* search, Heuristics, Local Search, Hill-Climbing algorithms.

I will focus on 2 practical local search techniques: Local Beam Search and Simulated Annealing Search.

<Insert a representative image of a local search, a graph where the maximum is gotten>

In Computer Science, a local search is an optimisation technique that improves a solution by repeatedly moving to a better neighbouring state. Instead of exploring every possible path, they focus on greedily finding efficient and practical solutions for complex problems.

One characteristic of local search is that at any time, there is always an intermediate “educated guess” answer ready. This feature is especially beneficial when there is time constraint. When the deadline is up, I can easily query the current best answer to get the result. 

Consider this example: numbers 8, 3, 6, 5, target 10. For simplicity, the only operators are + - * / without swapping positions of numbers. The score is the distance to the target (the lower the better). 

- Beam Search: “the talent show with only 2 winners”
    
    Local Beam Search takes 2 parameters: Beam Width, W, and Branching Factor, B. 
    Beam Width decides how many states are considered at each round. Branching Factor decides how many expansions are done for each expanded state.
    
    You build left to right. Each surviving expression proposes 2 next operators (B=2) and only the top 2 across all of them survive to the next round (W=2)
    
    **Round 1** (start from 8, try + and ×):
    
    | Partial | Value | Distance |
    | --- | --- | --- |
    | 8 + 3 | 11 | 1 ✅ |
    | 8 × 3 | 24 | 14 ✅ |
    
    Only 2 candidates, so both survive.
    
    **Round 2** (each survivor tries 2 operators with the 6):
    
    | Partial | Value | Distance |
    | --- | --- | --- |
    | 8 + 3 − 6 | 5 | 5 ✅ |
    | 8 + 3 × 6 | 26 | 16 ❌ |
    | 8 × 3 − 6 | 18 | 8 ❌ |
    | 8 × 3 ÷ 6 | 4 | 6 ✅ |
    
    **Round 3** (each survivor tries 2 operators with the 5):
    
    | Full expression | Value | Distance |
    | --- | --- | --- |
    | **8 + 3 − 6 + 5** | **10** | **0 🎯** |
    | 8 + 3 − 6 × 5 | −19 | 29 |
    | 8 × 3 ÷ 6 + 5 | 9 | 1 |
    | 8 × 3 ÷ 6 × 5 | 20 | 10 |
    
    Notice that the search frontier only has the size of 4 (which is B*W), keeping the search space relatively contained. 
    
    The catch is that a partial score is only a guess at how good the finished expression will be. Something that looks bad halfway, like 8+3x6=26, might have been one step from perfect, and beam search would never know because it already dropped it. A wider beam is safer but slower.
    
- Simulated Annealing: “the hiker in the fog”
    
    You always hold one complete expression. Each step,  you change one random operator.
    
    - If the result is better, always accept it
    - If it’s worse, accept it with probability e^(-how much worse/temperature)
    - The temperature starts high (willing to explore) and cools over time (gets picky)
    
    This is like annealing metal: heat it, then coll it slowly so it settles into a good state.
    
    | Step | Temp | Change | Expression | Value | Distance | Decision |
    | --- | --- | --- | --- | --- | --- | --- |
    | 0 | 50 | (random start) | 8 × 3 × 6 − 5 | 139 | 129 | — |
    | 1 | 50 | 2nd × → + | 8 × 3 + 6 − 5 | 25 | 15 | Better ✓ |
    | 2 | 50 | 1st × → + | 8 + 3 + 6 − 5 | 12 | 2 | Better ✓ |
    | 3 | 50 | 3rd − → × | 8 + 3 + 6 × 5 | 41 | 31 | Worse by 29: P = e^(−29/50) ≈ 56%, rolled yes ✓ (exploring while hot) |
    | 4 | 5 | 1st + → × | 8 × 3 + 6 × 5 | 54 | 44 | Worse by 13: P = e^(−13/5) ≈ 7%, rolled no ✗ (picky now) |
    | 5 | 5 | 3rd × → + | 8 + 3 + 6 + 5 | 22 | 12 | Better ✓ |
    | 6 | 5 | 2nd + → − | **8 + 3 − 6 + 5** | **10** | **0** | 🎯 |
    
    Step 3 looks like a mistake, since it went from distance 2 to distance 31. Those uphill steps are what let annealing escape dead ends, where every single change make things worse but the true answer is several changes away. Pure “only accept improvements” (hill climbing) gets stuick in those dead ends. 
    

Level 5: n integers, + - * /, with k targets

The final boss… deals no damage.

With k targets, organise it into a sorted array. Extra targets only add a cheap lookup at the end; cheap relative to the solution algorithm.

Well, the extension is easy, and it teaches us that generating a solution is often time much harder than querying the solution (is P≠ NP then?)

Scoreboard: the 16-variant table

(Reveal the full table and point out where the real boundaries are: input size, number range, operators. Mention the digits with */ case as an open curiosity)

Teaser: Expansion Packs

Expansion 1: Exponents. Value grow as towers. and the operator is neither commutative nor associative. Value sets explode even faster

Expansion 2: Modulo. Modulo bounds values, which might make some variant easier. 

Expansion 3: Floats. The integer-grid checkbox DP dies. “Exact Hit” stops meaning much, and precision errors become part of the game.

Conclusion:

Mathematicians have studied some games very vigorously and have learned a lot along the way. As curious minds, I have learnt that our goal need not be to reinvent the wheel, but to cleverly frame our problem so that it looks exactly like one of the well-researched games. I did not expect to be using complex algorithms to solve this children’s game I have learnt in my volunteer’s training. It was only when a simple Addition and Subtraction Game gets converted to a Subset Sum game, that everything changed. 

I hope this article also shows you that scalable algorithms is not straightforward. Like industrial chemical engineering, an algorithm that works in a small lab-sized example might choke in a real-world large-scale problem. Fortunately, it is through iterative deliberation and solution attempts that would scale up our algorithm.

Also here is a browser game you can try from today’s article. Go and beat the bot! (Choose 1 plausible fast algorithm, and build a pure browser version of the game. See if the user can get an answer as close or closer than the bot. When the round starts, the bot thinks and there is a yellow indicator light to say thinking, when the bot is done the indicator light turns green to say solved. Make sure a 1-1 challenge with points to be won, session only)