# Balance

Numbers from the headless simulator in `src/core`. Reprint them any time with `npm run balance`. The same checks run in `npm test` (see `tests/balance.test.ts`).

## Targets from the brief

* The clue reader's median score is at least 5 times the random bot's.
* Always buy ends under $50 in at least half its runs.
* The clue reader's median lands between $400 and $3,000.

## Result: 2,000 seeded mornings per bot

Seeds are `sim-0` to `sim-1999`, played at a fixed 10 ms step. All three checks hold with the numbers in the brief unchanged.

* Random bot: median $61, mean $76, P10 $19, P90 $143, best $610, under $50 in 39% of runs, sees 31.7 items, buys 10.2, haggles 12.3.
* Always buy: median $40, mean $88, P10 $9, P90 $205, best $4,875, under $50 in 57% of runs, sees 36.5 items, buys 28.2, haggles 0.
* Clue reader: median $1,235, mean $1,864, P10 $410, P90 $3,925, best $24,281, under $50 in 0% of runs, sees 64.7 items, buys 26.0, haggles 18.4.

Checks:

* Clue reader median over random median: 20.2x (5x needed).
* Always buy under $50: 57% (50% needed).
* Clue reader median: $1,235 ($400 to $3,000 needed).

Busts: 0% for every bot. With whole dollar prices and a $1 floor, a bought item always comes back as at least $1, so cash under $1 with an empty stall cannot happen after a purchase. The rule is still in the code as a safety net.

## Numbers as shipped

From the brief, unchanged:

* Morning 60 s, start $50, score is final cash.
* Clue chips at 0 s, 0.7 s and 1.4 s. Every item carries 3 clues.
* Haggle cuts the ask by 25%. First haggle chance: clueless 80%, fair 55%, greedy 30%. Each further haggle on the same item halves the chance. A failed haggle removes the item and locks input for 1.2 s.
* Stall of 4 slots, 4 s hold, sale at true value, everything left sells at 0 s.
* Net worth N = cash plus what was paid for stall items, never below 50.
* Tier shares and guide bands, hidden trait shares and multipliers, seller shares and ask bands: exactly the tables in the brief.
* Authenticity chip on 60% of good and better items. Seller speech bubble true 70% of the time.

Numbers the brief left to me (marked `tune` in `src/core/run.ts`):

* Slide in: 350 ms before a new item accepts input.
* DEAL stamp: 450 ms input lock after a won haggle.
* Haggles per item capped at 6 (by then the chance is tiny anyway).
* Input buffer: a press made up to 220 ms before input unlocks still counts, so a card that is still landing never eats a tap.

Grails: every grail tier item is one of 40 fixed grails (`src/core/grails.ts`), so the Finds shelf can fill in. Picking which grail adds one random draw to grail items only, which moved the numbers above by a few dollars (Milestone 2).

How clues are chosen (`src/core/items.ts`):

* Every item starts with a condition chip, a box chip and a seller bubble.
* On 60% of good, rare and grail items an authenticity chip replaces one of those three at random.
* The seller bubble talks about condition, authenticity or the box. When it lies, it claims a different value for that trait.
* Chips are always true.

## The bots

* Random: waits 0.2 to 2.0 s, then does a random action. A buy it cannot afford becomes a pass.
* Always buy: buys at 0.3 s whenever it can. With a full stall it waits for a slot. With too little cash it waits for a sale, or passes when the stall is empty.
* Clue reader: updates its belief about the hidden traits from the chips (certain) and the seller bubble (70% weight), enumerates all 16 hidden outcomes, and scores buy, haggle, wait and pass by expected profit. Its own numbers: reaction 0.2 s after each clue, one second of the morning is worth 3% of net worth, tying cash up on the stall costs 15% of the ask, a wait is expected to deliver 80% of the perfect information value, and it waits up to 1.5 s for a stall slot.

## Sensitivity of the clue reader (600 mornings each)

Changing one bot number at a time keeps the median inside the window, so the window is not a knife edge:

* Reaction 0.1 s: median $1,654. Reaction 0.35 s: median $810.
* Time value 2%: $1,060. Time value 5%: $1,551.
* Hold cost 5%: $1,299. Hold cost 30%: $1,166.
* Info quality 0.5: $1,380. Info quality 1.0: $1,045.
* Slot wait 4 s: $1,282.

A human who reads clues at roughly the clue reader's speed should land near $1,000. The P90 of $3,925 is the kind of run that makes a share card.

## Rent Week (added 29 Nov 2026)

Seven mornings in a row from `src/core/week.ts`. Cash carries over. A morning is cleared by ending it with at least the target: 1.5, 2, 3, 4, 6, 9 and 12 times the cash that morning started with. A cleared morning offers three perks, pick one. Wednesday, Friday, Saturday and Sunday each bring one hazard. Miss a target and the week ends.

Perks (levels): Fast Talker, a won haggle cuts 10 points more (2). Silver Tongue, haggles work 25% more often (2). Thick Skin, a lost haggle costs half the wait (1). Quick Eye, clues at 0, 0.3 and 0.6 s (1). Hot Stall, items sell one second sooner (2). Early Bird, 8 more seconds (2). Regulars, real items sell for 10% more (3). Receipt Book, a fake pays back 40% of its price (2). Friendly Landlord, every target 12% lower (2).

Hazards: Rain Coming, 12 seconds shorter. Slow Crowd, items take 2 seconds longer to sell. Stubborn Sellers, haggles work a third less often.

Result of `npm run balance:week`, 600 seeded weeks per bot, perks picked at random:

* Clue reader, reaction 0.2 s (faster than a person): wins the week 91%.
* Clue reader, reaction 0.45 s (a sharp, practised player): wins 47%. Most losses come on Friday to Sunday.
* Clue reader, reaction 0.8 s (a decent player): wins 4%. Usually out between Wednesday and Friday.
* Clue reader, reaction 1.3 s (a new player who reads everything): wins 1%. Usually clears two or three mornings.
* Random bot: never wins. Clears Monday 37% of the time.

So a new player gets a few mornings in, a practised one wins about half their weeks. These are bots, not people; the targets are the numbers to move if real players find it too hard or too easy (`QUOTA_MULT`). `tests/week.test.ts` keeps the sharp bot between 25% and 70%.

A plain morning (Daily and Free Play) is unchanged: the new rule fields default to off, and the numbers at the top of this file still hold.
