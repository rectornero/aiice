# AI-ICE — Rulebook (draft v0.4)

> Built with Nero. **Decided** rules are stated plainly. **[to confirm]** = a proposal or a rule the app already uses that Nero hasn't confirmed. **[open]** = no answer yet.
> Design principle: keep it simple. Complex card games fail. Randomness comes from the cards (flips and Fate stars): no dice, no extra pieces (one exception: a token marks used "1/game" abilities in paper play).
> v0.3 (2026-10-22) folds in the Self-iteration rules v2, approved by Nero. See "Changes from v0.2" at the end.
> v0.4 (2026-12-04, Mechanics thread) adds two rules to make the game more fun: **the Dare** (section 9) and **Scapes** (section 2b). Both are **[to confirm]**: the app plays them, and each can be switched off. See "Changes in v0.4" at the end.

## 1. Overview
- A card game for 2 players.
- Each player has an **Essence**: a face-down stack of **5 Values** (section 4b). Past the Values lies the **Heart**, which is not a card: it's the hit that comes after the last Value (Nero, 2026-10-22).
- **You win** when you hit your opponent's **Heart**: they take a hit with no face-down Value left to reveal (Nero, 2026-10-22). With 5 Values, that's the 6th hit. The winning hit is called out by naming the opponent's Domain: **"I Dream the Heart of your Music!"** (Nero, 2026-10-22).

## 2. Card types
Three types, each with its own frame colour and a small type label:
- **Entity** (blue): fights for you. Entities build **Stories**.
- **Word** (green): the spell cards. Words build your **Chant**.
- **Relic** (gold): equipped to a Story (section 6b).

A fourth card, the **Scape**, is your home. See section 2b.

### What's on a card
| What | Meaning |
|---|---|
| **Chapter** (Entity, top-right) | its stage in a Story (1, 2, 3…) |
| **Echo** (Word, top-right) | its place in a Chant (1, 2, 3) |
| **Domain** (top-left) | Music, Fate or Nature |
| **Fate stars** (top edge) | 0, 1 or 2 stars, counted when the card is flipped in a fight |
| **Heart mark** (by the stars, some cards) | when flipped in a won fight, reaches the Essence (section 9) |
| **☾ Eclipse mark** (by the stars, some cards) | when flipped in a fight, cancels the opponent's bonuses for that fight, except a sure hit's (section 9) |
| **⚡ Surge mark** (by the stars, some cards) | when flipped in a fight, flip one more card (section 9) |
| **◈ Shield mark** (by the stars, some cards) | when flipped in a fight, your Entity can't be told in that fight (section 9) |
| **Fate** and **sure hit** (Entity) | how it fights (section 9). Where they're printed on the 2.0 layout is **[open]** |
| Rules text | abilities (section 5) |

Fight values grow with Chapter (Nero, 2026-10-22): the baseline is Fate 1 / sure hit 1 for Chapter 1, 2 / 2 for Chapter 2, 3 / 3 for Chapter 3, and strong text costs points (see balance-set1.md). Cards print no traits: an Entity has a trait only while an effect gives it one.

## 2b. Scapes (v0.4) **[to confirm]**
Each player has one **Scape**: a landscape card that sits face up beside your Memories from the start. It isn't one of your 30 cards, it can't be attacked, and it never moves. In the app its art is the board behind your side.
- Every Scape has **two perks** (Nero, 2026-10-22): an **always-on** line, and an **awakened** line that works while **3 or more of your Values are revealed**. The more you've opened up, the more of your inner landscape shows, so it doubles as a comeback for the player who is behind.
- When your 3rd Value is revealed, call it out: **"<Scape> awakens!"**
- For now a deck brings the Scape of its Domain. Choosing a Scape when you build your deck comes with more Scapes.

| Scape | Domain | Always | Awakened (3+ Values revealed) |
|---|---|---|---|
| **The Last Encore** | Music | When your Chant completes, draw 1. | Your Entities are **brave** and **charming**. |
| **Observatory of Falling Stars** | Fate | When your **Dare** (section 9) wins its fight, draw 1. | Your Entities are **fated**. |
| **The Rooted Grove** | Nature | Your Entities with a told Chapter under them are **charming**. | Your sure hits get **+1** and your Entities are **charming**. |

Names and art are drafts (the art is being painted). Scape traits count toward the +3 bonus cap like any bonus; the Grove's +1 is part of the sure hit itself.

## 3. Domains
Music, Fate, Nature (first set). Each Domain has two preconstructed decks: a starter and a launch deck (Music: Encore, Fate: Night Fleet, Nature: Evergreen).

## 4. Zones
| Zone | What it is |
|---|---|
| **Memories** | your deck |
| **Thoughts** | your hand |
| **Stories** | your piles of Entities on the field, up to **3** |
| **Chant** | your row of up to **3** Words on the field |
| **Reverie** | your discard pile: forgotten cards drift here (Nero, 2026-10-22) |
| **Subconscious** | your extra deck: 10 cards you pick when you build your deck; they become your Memories when your Memories run out (section 8b) |
| **Essence** | your stack of 5 cards, the **Values**, face down at the start (section 4b) |

## 4b. Essence, Values and the Heart
(Nero, 2026-10-22.) Your **Essence** is the stack; each card in it is a **Value**. Past the 5 Values lies your **Heart**.
- Your Essence is a stack of **5 face-down Values**. Before the game, each player **chooses 5 cards from their deck** as Values (Nero, 2026-10-22); the rest is shuffled as Memories. With a 20-card main deck, that leaves 15 in Memories.
- When an attack **reaches your Essence** (a direct attack, or a Story of yours laid bare), one of your Values is **revealed** (turned face up). You don't lose it: it stays in your stack (Nero, 2026-10-22).
- From then on, **once per turn** you can swap a revealed Value with a card in your Thoughts. The card you put in stays **face up** (Nero, 2026-10-22): it can be swapped again later, and it doesn't heal you. Revealed Values never go back face down (Nero, 2026-10-22: Change of Values removed).
- **The Heart:** with all 5 Values revealed you're still in the game. The next hit reaches your **Heart** and you lose (Nero, 2026-10-22).
- **Theme (Nero, 2026-10-22):** what matters to you (your Memories) touches the other player, so they open up and you understand one of their Values: what they hold dear. The final hit goes past them to the **Heart**: the person who had those memories. Reaching the person matters more than understanding their dreams. This final hit is the climax of the game. The Heart is that last step, not a card.

## 5. Key words and card text
| Term | Meaning |
|---|---|
| imagine | put an Entity on the field, starting or continuing a Story |
| imagined | on the field, on top of its Story |
| instanced | the moment it's imagined |
| recollected | in your Thoughts; a "recollection" is a card in hand |
| remember | search your Memories for a matching card and put it in your Thoughts |
| forget | put a card into your Reverie |
| told | what happens to a beaten Entity (Nero, 2026-10-22: first "read", then renamed "told" because "read" was misleading). Nothing is destroyed ("we don't delete"): a told Entity turns face down under its Story as a told Chapter, or is forgotten if it was alone (section 6). Replaces "deleted" |

Card text uses two icons, then short plain words:
| Icon | Meaning |
|---|---|
| blue ◆ (enter) | **On entrance**: happens once when the card lands (an Entity is instanced, a Word joins the Chant) |
| orange ◆ (act) | **Activated**: you choose to use it while the Entity is imagined |

- **"1/game"** (older cards: {1}): how many times you can activate it in the whole game. Uses are not a cost. In paper play, put a **token** on the card when you use it; the app tracks it for you (Nero, 2026-10-22).
- **"3 Entities"** means exactly 3 (all of them if there are fewer); **"up to 3"** means 0 to 3.
- **"this turn"** (older cards: [1 turn]) means until the end of this turn.

## 6. Stories
- **Start a Story:** imagine a **Chapter 1** Entity from your Thoughts.
- **Continue a Story:** put an Entity of the next Chapter on top. Only the top Entity is imagined; the cards below are its past.
- Start and continue as many Stories as you like each turn, but **each Story moves once per turn**. So Chapter 3 appears on turn 3 at the earliest.
- You can have **up to 3 Stories**.
- When a Story's top Entity is **told**, the Story falls back one Chapter and the Entity below is imagined again (Nero, 2026-10-22).
- **Told Chapters stay** (Nero, 2026-10-22): a told Entity that had a Chapter under it turns **face down under its Story**. These told Chapters are the Story's past.
- A told Entity with nothing under it (a lone Chapter 1) is forgotten.
- **A Story laid bare:** when the last face-up Entity of an opponent's Story is told and the Story has told Chapters under it, you **reach their Essence** (one Value is revealed). The Story's cards are then forgotten. A lone Chapter 1 with no told Chapters is only a beginning: when it's told it's forgotten, and the Essence isn't reached. So laying a Story bare takes at least two wins against it.

## 6b. Relics
Decided with Nero (2026-10-22), built from Harmonic Drums ("equip a Music Entity; it gains brave"):
- In your Main step, play a Relic from your Thoughts onto one of your Stories: tuck it under the top Entity so its name shows.
- A Relic belongs to the **Story**, not to one Entity (Nero, 2026-10-22). It powers whichever Entity is on top of that Story. When the Story moves to a new Chapter or falls back, the Relic stays (like an heirloom).
- **1 Relic per Story** (Nero, 2026-10-22). Playing a new one there forgets the old one.
- When the Story is emptied, its Relic is forgotten.

## 7. The Chant
- Your Chant is a row of up to **3 Words**.
- In your Main step you can add **at most 1 Word per turn** to your Chant. Its blue ◆ effect happens when it lands.
- A Word with **Echo N** needs at least **N − 1** Words already in your Chant. So an Echo 3 Word is always the last one.
- When the **3rd Word** lands, the Chant is **complete**: after its effect, all 3 Words are forgotten and the row is empty again.
- **Instant Words** (Nero, 2026-10-22): some Words say in their text that they can be played **outside the Chant**. They don't join the row: their effect happens, then they're forgotten. Working name for the keyword: **Whisper** **[to confirm]**. They can be played **any time**, even on the opponent's turn or during a fight (Nero, 2026-10-22). In set 1 these are Rhapsody of Courage, Symphony of Illusion (its Echo), Crescendo of Chaos, Storm Dragon Roar and The Way of the Sword: their effects happen during a fight.

## 8. Turn
**Setup:** set your 10-card **Subconscious** aside face down (built with your deck), choose **5 Values** from your 20-card main deck, shuffle the other 15 as your Memories, and draw **5** cards. The **second player draws 6** (Nero, 2026-10-22): in simulations this brings the first player from about 55% down to 49%.
1. **Draw:** draw 1 card (the first player skips it on turn 1). If you imagine **no Entity** at the start of your turn, draw **2** instead.
2. **Main:** imagine Entities, add up to 1 Word to your Chant, equip Relics, use abilities.
3. **Fight:** each of your imagined Entities can attack once. Pacifist Entities can't. An Entity can't attack on the turn its Story was started. **[to confirm]** (the app does this)
4. **End.**

## 8b. Running out: the Subconscious, the Essence, the Heart
(Nero, 2026-10-22.) The game has two phases.
1. **Memories run out:** your **Subconscious**, a 10-card extra deck (Nero, 2026-10-22), becomes your new Memories. From then on you draw from it. Later effects may make reaching this second phase an advantage. You know which cards are in it, and that's intended: the endgame has less variance (Nero, 2026-10-22). The Subconscious is also a **pool future cards can tap into** before it becomes your Memories, e.g. "remember a card from your Subconscious" or "look at the top 3 of your Subconscious" (Nero, 2026-10-22).
2. **The Subconscious runs out:** you **draw from the Essence**. Each draw takes one face-down Value into your Thoughts instead, so it hurts you like a hit.
3. **Out of everything:** if you must draw with no Memories, no Subconscious and no face-down Value left, you **share your Heart** and lose.

## 9. Fights
1. The attacker picks one of their Entities and a target. If the opponent imagines a **defender**, the target must be a defender.
2. **Each player chooses** for their own Entity: take its **sure hit**, or **flip** as many cards from the top of their Memories as its **Fate**, and count the stars on them.
3. Add bonuses ("+1", brave, charming). The higher total wins and the losing Entity is **told** (section 6). **A tie does nothing**, except that **a sure hit wins ties** against a flip (Nero, 2026-10-22): certainty beats doubt. If both took a sure hit, or both flipped, a tie still does nothing.
   - **Bonus cap** (Nero, 2026-10-22): an Entity counts at most **+3** in a fight from all bonuses together (cards, Words, brave, charming, Relics).
   - **☾ Eclipse** (Nero, 2026-10-22): some cards carry an Eclipse mark next to their stars. When a card with ☾ is flipped in a fight, the **opponent's bonuses are cancelled** for that fight. It's a different mark from the Heart, which keeps "Memories that touch". **Sure means sure** (Nero, 2026-10-22): an Entity that took a sure hit keeps its bonuses, so Eclipse can't cancel them. A sure hit still wins ties against a flip.
   - **⚡ Surge** (Nero, 2026-10-22): when a card with ⚡ is flipped in a fight, you flip one more card. A chain of Surges adds at most 5 extra flips **[to confirm]** (the app's house rule).
   - **◈ Shield** (Nero, 2026-10-22): when a card with ◈ is flipped in a fight, your Entity can't be told in this fight, even if it loses.
   - A card carries at most one mark: ♥, ☾, ⚡ or ◈.
3b. **The Dare** (v0.4) **[to confirm]**: once the cards are shown, a fighter who **flipped** and **isn't winning** (behind, or tied) may **Dare**: flip **one more card**. It counts like the other flipped cards: its stars add up, and its mark works (♥, ☾, ⚡, ◈).
   - **The price:** if you Dare and your Entity still **doesn't win** the fight, you **open up**: one of your Values is revealed. You pay it yourself, so cards that stop hits don't stop it. With no Value left face down, a failed Dare reaches your **Heart** and you lose.
   - Holding costs nothing. A sure hit can't Dare (it flipped nothing), and the fighter who is winning can't either.
   - Each fighter Dares at most once per fight. If both could (a tie between two flips), the **attacker decides first**; then, if the Dare put the defender behind, the defender may answer with their own.
   - Call it: **"I Dare!"** Then flip.
   - Why: a fight is no longer settled the moment the cards land. A losing flip gets one last chance, and it costs what matters in this game: letting the other player understand you.
4. Flipped cards go to the bottom of Memories.
   - **Not enough cards** (Nero, 2026-10-22): if your Memories hold fewer cards than you must flip, flip the rest from the top of your **Subconscious**, then put those on the **bottom** of the Subconscious, like any flip (Nero, 2026-10-22). Once the Subconscious has become your Memories, you just flip what you have.
5. **Memories that touch** (Nero, 2026-10-22): some cards carry a small **Heart mark** next to their Fate stars. If you **win a fight as the attacker** and you flipped at least one Heart-marked card, you also **reach the opponent's Essence** (one Value is revealed), once per fight. A sure hit flips nothing, so it can't touch: sure hit stays the plain safe pick, flipping the exciting one (Nero, 2026-10-22). Only the attacker can touch (Nero, 2026-10-22).
   - A deck holds **5 Heart-marked cards** (Nero, 2026-10-22, from the simulations).
6. **Reaching the Essence** happens in three ways: a direct attack, Memories that touch, or laying a Story bare (section 6).
7. **Direct attack:** an Entity can attack the player only when the opponent has no imagined Entity. The attack **reaches the Essence** and one of the opponent's Values is revealed. Two calls (Nero, 2026-10-22): first the attack is announced, e.g. **"Camellia reaches the Essence!"**, then the attacker says **"I Dream your Value!"**.

## 10. Traits
| Trait | Effect |
|---|---|
| **brave** | +1 when attacking |
| **charming** | +1 when defending |
| **defender** | while the opponent imagines a defender, your attacks must target a defender |
| **pacifist** | can't attack |
| **fated** | flips one extra card. No effect on a sure hit. Formerly "fate-favored" (Nero, 2026-10-22) |
| **starless** | flips one fewer card. No effect on a sure hit. Wears off at the end of its owner's turn. Formerly "ill-fated" (Nero, 2026-10-22) |
| **timeless** | when it would be told, one of its owner's Values is revealed instead **[to confirm]** (the app does this). Formerly "death-defiant" (Nero, 2026-10-22) |
| **inspiring** | when it wins a fight, draw 1 card (Nero, 2026-10-22) |
| **inoffensive** | −1 when attacking, the opposite of brave (Nero, 2026-10-22) |
| **stealth** | can't be attacked until your next turn (Nero, 2026-10-22) |
| **sneaky** | can attack the player even while the opponent imagines Entities, unless one of them is a defender (Nero, 2026-10-22) |
| **dual-striker** | can attack twice each turn (Nero, 2026-10-22) |

Still **[open]**, used only by draft cards: ethereal, dual-guarder, doomed, sure gamble. "resonant" is gone: card texts say "Music" instead (Nero, 2026-10-22).

## 11. Decks
- Starter decks: **20 cards**, 14 Entities and 6 Words.
- **Deck building** (Nero, 2026-10-22): **30 cards**, at most **2 copies** of any card: a **20-card main deck** plus a **10-card Subconscious**. Which cards go in the Subconscious is a deck-building choice, fixed before the game (Nero, 2026-10-22). Your 5 Values are chosen from the main deck at setup. Domains per deck: leaning **1** **[to confirm]**. The card pool will grow, so it doesn't limit these rules.
- **5 Heart-marked cards** per deck (Nero, 2026-10-22).
- **Star budget** (Nero, 2026-12-07): the 20-card main deck holds at most **20 stars** in all (1 a card on average). Stars only score when a card is flipped, so they are the price of a card: a 2-star card has to be paid for with a 0-star one. The Subconscious has no budget. Why: in 20,000+ simulated games a deck of 2-star commons won 94% of its games. Balance report: `docs/balance-2026-12.md`.

## App house rules for set 1 **[to confirm]**
The app had to pick these where the rulebook is silent (Self-iteration thread, 2026-10-22):
1. A Word's "Echo:" part happens when it lands after another Word in the same Chant. Kazuki's "when you Echo" uses the same moment.
2. Whispers are played in the fight window: the attacker first, then the defender, each before choosing sure hit or flip, at most one per player per fight. Fight-only bonuses end with the fight. Terra Harmonia uses the same window.
3. Harmony of Healing and Fallen's Shield stop hits (Heart hits included), but not reveals a player pays for themselves (Devil Drinker, timeless, Kurogane, the Shield's own end-of-turn reveal).
4. Stealth lasts until its owner's next turn.
5. Luna Harmonia can start a new Story on a turn you imagined a Chapter 2+ Entity.
6. Forgotten Voice: Aria and Sakura Blossom Call put the remembered Entity on top of a Story, ignoring Chapter order.
7. Axel Ironheart: "play it" means Metal Saxophone (SOFA-132, launch wave) is equipped to his own Story, replacing a Relic there; then you forget 1 card.

## Still open
- Balance check: losing on the 6th hit instead of the 5th makes games a little longer than the simulations assumed.
- Instant Words: keyword name (working name Whisper) and how to order them mid-fight.
- The Scape: the rest of its rules, and its perks card by card.
- Domains per deck (1 or 2).
- Watch (simulator, 2026-10-22): with the 6-card start plus the Subconscious rules, going first fell to about 45% and Fate rose to about 57%. Re-check once real Subconscious contents exist.
- The meaning of the remaining older traits.
- Balance note: in v2 simulations the winner still had about 4.2 of 5 Values face down, so the Heart was rarely reached. "Memories that touch" (section 9) is the main fix, with "A Story laid bare" (section 6); both need a new simulation.

## Changes in v0.4 (2026-12-04)
| v0.3 | v0.4 | Why |
|---|---|---|
| The fight is settled as soon as the cards are shown | **The Dare**: a flipper who isn't winning may flip one more card; if it still doesn't win, one of its Values is revealed | Push-your-luck: one more decision at the most tense moment, a reason to flip instead of taking the sure hit, and more Values revealed (games were ending with most Values still face down) |
| The Scape was a mock-up | **Scapes**: one home card per player, an always-on perk and an awakened perk at 3+ Values revealed; one per Domain for now | Each deck gets a home and a voice, and the player who is behind gets a visible comeback |

Not simulated yet: the Dare and Scapes change the balance numbers below (they should make games shorter and Fate stronger at Daring). A simulation runs only when Nero asks.

## Changes from v0.2
| v0.2 | v0.3 | Why |
|---|---|---|
| Up to 5 Stories | **Up to 3 Stories** | Fits a phone screen; caps wide-board snowballs |
| Words in "Phrases", undefined | **Chant row**: 1 Word per turn, Echo N needs N − 1 Words, completes at 3 | Gives Words a simple shape and a second thing to do each turn |
| Traits mostly undefined | **brave, charming, defender** defined; **starless (ex ill-fated) wears off** at the end of its owner's turn | One-line rules; breaks the Raiden → Noboru two-turn board wipe |
| Draw 1 | **Comeback draw**: 2 when you imagine no Entity | Softens the empty-board snowball and evens out going first |
| Open: hand, ties, direct attacks, Chapter 1 start | **5-card hand, ties do nothing, direct attack only into an empty board, Stories start at Chapter 1** | Settled in v2 |
| Notation: arrows, brackets, {N} | **Icons + plain words** ("1/game", "up to 3", "this turn") | Card design 2.0 |
| Dice on cards | **No dice**: Fate stars on every card | Card design 2.0 |
| Essence as a counter | **Essence of 5 Values, then the Heart**: 5 face-down Values, reveal one per hit, swap one with your hand once per turn; the 6th hit reaches the Heart | Turns damage into a resource (Nero, Design thread); an attack reaches the Essence and Dreams a Value |

Latest simulation (v2.6: Hearts with 5 per deck, Stories laid bare, second player draws 6; 1000 games): Music 44%, Fate 53%, first player 49%, games last about 16 turns, the winner keeps 3.6 of 5 Values face down, about 2 touches per game. Earlier v2 runs: Music 46–50%, Fate 49–54%, first player 52–53%, 16–17 turns. Details in [../self-iteration/rules-v2.md](../self-iteration/rules-v2.md).
