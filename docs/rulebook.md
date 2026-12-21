# Contrary Cards (AI-ICE) — Rulebook (draft v0.5)

> Built with Nero. **Decided** rules are stated plainly. **[to confirm]** = a proposal or a rule the app already uses that Nero hasn't confirmed. **[open]** = no answer yet.
> Design principle: keep it simple. Complex card games fail. Randomness comes from the cards (flips and Fate stars): no dice, no extra pieces (one exception: a token marks used "1/game" abilities in paper play).
> v0.3 (2026-10-22) folds in the Self-iteration rules v2, approved by Nero. See "Changes from v0.2" at the end.
> v0.4 (2026-12-04, Mechanics thread) adds two rules to make the game more fun: **the Dare** (section 9) and **Scapes** (section 2b). Nero kept both (2026-12-04). See "Changes in v0.4" at the end.
> v0.5 (2026-12-07, Rules thread) settles edge cases, tested in a **rules lab** (bot-vs-bot games over all three starter-deck pairings, `src/game/rules-lab.test.ts`). New rulings are marked **[ruling]**: the app plays them, each can be switched off, and Nero can overturn any of them. The timing questions are gathered in **section 12**. See "Changes in v0.5" at the end.
> v0.6 (2026-12-07, Value pick thread): your 5 Values are **split from your opening draw** (section 4b), because choosing them from the whole deck had one obvious answer. Nero picked it from the tested options (2026-12-07). See "Changes in v0.6" at the end.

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
| **Domain** (top-left) | Music, Fate, Nature or Tech |
| **Fate stars** (top edge) | 0, 1 or 2 stars, counted when the card is flipped in a fight |
| **Heart mark** (by the stars, some cards) | when flipped in a won fight, reaches the Essence (section 9) |
| **☾ Eclipse mark** (by the stars, some cards) | when flipped in a fight, cancels the opponent's bonuses for that fight, except a sure hit's (section 9) |
| **⚡ Surge mark** (by the stars, some cards) | when flipped in a fight, flip one more card (section 9) |
| **◈ Shield mark** (by the stars, some cards) | when flipped in a fight, your Entity can't be told in that fight (section 9) |
| **Fate** and **sure hit** (Entity) | how it fights (section 9). Where they're printed on the 2.0 layout is **[open]** |
| Rules text | abilities (section 5) |

Fight values grow with Chapter (Nero, 2026-10-22): the baseline is Fate 1 / sure hit 1 for Chapter 1, 2 / 2 for Chapter 2, 3 / 3 for Chapter 3, and strong text costs points (see balance-set1.md). Cards print no traits: an Entity has a trait only while an effect gives it one.

## 2b. Scapes (v0.4, Nero kept it 2026-12-04)
Each player has one **Scape**: a landscape card that sits face up beside your Memories from the start. It isn't one of your 30 cards, it can't be attacked, and it never moves. In the app its art is the board behind your side.
- Every Scape has **two perks** (Nero, 2026-10-22): an **always-on** line, and an **awakened** line that works while **3 or more of your Values are revealed**. The more you've opened up, the more of your inner landscape shows, so it doubles as a comeback for the player who is behind.
- When your 3rd Value is revealed, call it out: **"<Scape> awakens!"**
- For now a deck brings the Scape of its Domain. Choosing a Scape when you build your deck comes with more Scapes.

| Scape | Domain | Always | Awakened (3+ Values revealed) |
|---|---|---|---|
| **The Last Encore** | Music | When your Chant completes, draw 1. | Your Entities are **brave** and **charming**. |
| **Observatory of Falling Stars** | Fate | When your **Dare** (section 9) wins its fight, draw 1. | Your Entities are **fated**. |
| **The Rooted Grove** | Nature | Your Entities with a told Chapter under them are **charming**. | Your sure hits get **+1** and your Entities are **charming**. |
| **The Starwright Drydock** | Tech | Your Entities that hold a Relic are **brave**. | Your Entities that hold a Relic get **+1**. |

Names and art are drafts (the art is being painted). Scape traits count toward the +3 bonus cap like any bonus; the Grove's +1 is part of the sure hit itself.

## 3. Domains
Music, Fate, Nature (first set) and **Tech** (fourth Domain, Nero's pick 2026-12-21: the Night Fleet's engineers; gadget Relics, and Entities that **hold a Relic** hit harder). Music, Fate and Nature each have a starter and a launch deck (Music: Encore, Fate: Night Fleet, Nature: Evergreen); Tech has a starter for now.

An Entity **holds a Relic** while a Relic is tucked under its Story.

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
- Your Essence is a stack of **5 face-down Values**. At setup each player shuffles their 20-card main deck (the Memories) and **draws 10** (the second player **11**). You **set 5 of them face down as your Values** and keep the rest as your opening hand (Nero, 2026-12-07). Every card you hide is a card you don't start with: that's the choice. The other 10 cards (9 for the second player) stay as Memories.
- Why not choose any 5 of the 20 (v0.5)? Hiding the high-Chapter cards you don't want to draw early, then swapping them back once revealed, was the obvious pick: it beat a random pick by 7 points in 20,000 bot games and pushed the Fate starter to 72%. With the split, no simple rule wins (hide high Chapters, hide 0-star cards, or pick at random: all within 4 points of the bot's careful pick). Details: [values-lab.md](values-lab.md).
- When an attack **reaches your Essence** (a direct attack, or a Story of yours laid bare), one of your Values is **revealed** (turned face up). You don't lose it: it stays in your stack (Nero, 2026-10-22).
- From then on, **once per turn, in your Main step,** you can swap a revealed Value with a card in your Thoughts. The card you put in stays **face up** (Nero, 2026-10-22): it can be swapped again later, and it doesn't heal you. Revealed Values never go back face down (Nero, 2026-10-22: Change of Values removed).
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

**Reading card text** **[ruling]** (the app has always read cards this way):
- Text that doesn't say **"your"** or **"enemy"/"opponent's"** reaches any Entity, yours or theirs.
- "If it already has it, +N instead" counts a trait from anywhere: a card, a Relic, a Word or your Scape.
- **"Reveal 1 of your Values instead"** (timeless, Kurogane) only works while you have a **face-down** Value. With none left, the Entity is told as usual. Before v0.5 it reached your own Heart and lost you the game: in the lab that ended 14% of games, always by surprise.
- A Value you **reveal yourself** (a Dare's price, timeless, Kurogane, Devil Drinker) is a price, not a hit: cards that stop hits (Harmony of Healing, Fallen's Shield) don't stop it.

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
- **Instant Words** (Nero, 2026-10-22): some Words say in their text that they can be played **outside the Chant**. They don't join the row: their effect happens, then they're forgotten. Working name for the keyword: **Whisper** **[to confirm]**. They are played **only in a fight**, from your Thoughts, in the fight window (section 12, step 2): the attacker first, then the defender, before choosing sure hit or flip, at most **one per player per fight**. Their fight bonuses end with the fight (Nero, 2026-12-07). In set 1 these are Rhapsody of Courage, Symphony of Illusion (its Echo), Crescendo of Chaos, Storm Dragon Roar and The Way of the Sword. "Before a fight" in a Whisper's text means this window.

## 8. Turn
**Setup:** set your 10-card **Subconscious** aside face down (built with your deck), shuffle your 20-card main deck as your Memories and draw **10**, then set **5** of them face down as your **Values** and keep the other **5** as your hand (v0.6). The **second player draws 11 and keeps 6** (Nero, 2026-10-22): in simulations this brings the first player from about 55% down to 49%.
1. **Draw:** draw 1 card (the first player skips it on turn 1). If you imagine **no Entity** at the start of your turn, draw **2** instead.
2. **Main:** imagine Entities, add up to 1 Word to your Chant, equip Relics, use abilities.
3. **Fight:** each of your imagined Entities can attack once. Pacifist Entities can't. An Entity can't attack on the turn its Story was started; one that **continued** a Story can. **[ruling]** Keep it: in the lab, without it going first wins only 36% of games and games last 9 turns instead of 13.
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
   - **⚡ Surge** (Nero, 2026-10-22): when a card with ⚡ is flipped in a fight, you flip one more card. A Surge card flipped by a Surge surges too. **[ruling]** No cap is needed: a fight never flips the same card twice (step 4), so a chain stops when you run out of cards. (Until v0.5 the app capped it at 5 extra flips.)
   - **◈ Shield** (Nero, 2026-10-22): when a card with ◈ is flipped in a fight, your Entity can't be told in this fight, even if it loses.
   - A card carries at most one mark: ♥, ☾, ⚡ or ◈.
   - **[ruling]** The +3 cap and ☾ Eclipse work on the **total** of an Entity's bonuses and penalties (−N, inoffensive): the cap keeps it at +3 at most, Eclipse turns a positive total into 0, and a negative total always stays. Both fighters can flip ☾: then neither keeps its bonuses (a sure hit still keeps its own).
   - **[ruling]** An Entity that would flip **0 cards** (starless on Fate 1) takes its sure hit instead, so it can't Dare either.
3b. **The Dare** (v0.4, Nero kept it 2026-12-04): once the cards are shown, a fighter who **flipped** and **isn't winning** (behind, or tied) may **Dare**: flip **one more card**. It counts like the other flipped cards: its stars add up, and its mark works (♥, ☾, ⚡, ◈).
   - **The price:** if you Dare and your Entity still **doesn't win** the fight, you **open up**: one of your Values is revealed. You pay it yourself, so cards that stop hits don't stop it. With no Value left face down, a failed Dare reaches your **Heart** and you lose.
   - Holding costs nothing. A sure hit can't Dare (it flipped nothing), and the fighter who is winning can't either.
   - Each fighter Dares at most once per fight. Whoever isn't winning and hasn't Dared yet may Dare, the **attacker first** if both could (a tie between two flips). So a Dare can be answered: if it puts the other fighter behind (or level) and they haven't Dared yet, they may Dare in turn. **[ruling]** (Until v0.5 the rulebook only described the tie; the app already played it this way.)
   - A Dare can't flip a card that is already on the table this fight (step 4). With nothing left to flip, you can't Dare.
   - A ◈ Shield flipped by your Dare still keeps your Entity from being told, but if it doesn't win, you still pay the price.
   - Call it: **"I Dare!"** Then flip.
   - Why: a fight is no longer settled the moment the cards land. A losing flip gets one last chance, and it costs what matters in this game: letting the other player understand you.
4. Flipped cards **stay on the table until the fight ends**, then go to the bottom of Memories in the order they were flipped. **[ruling]** A fight never flips the same card twice: Surges and Dares take only cards that haven't been flipped this fight.
   - **Not enough cards** (Nero, 2026-10-22): if your Memories hold fewer cards than you must flip, flip the rest from the top of your **Subconscious**, then put those on the **bottom** of the Subconscious, like any flip (Nero, 2026-10-22). Once the Subconscious has become your Memories, you just flip what you have.
5. **Memories that touch** (Nero, 2026-10-22): some cards carry a small **Heart mark** next to their Fate stars. If you **win a fight as the attacker** and you flipped at least one Heart-marked card, you also **reach the opponent's Essence** (one Value is revealed), once per fight. A sure hit flips nothing, so it can't touch: sure hit stays the plain safe pick, flipping the exciting one (Nero, 2026-10-22). Only the attacker can touch (Nero, 2026-10-22).
   - A deck holds **5 Heart-marked cards** (Nero, 2026-10-22, from the simulations).
   - **[ruling]** Touch works even if the defender's Entity was shielded (◈) and isn't told: the Entity is safe, the person isn't. If the same win also lays a Story bare, both count: two Values are revealed.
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
| **timeless** | when it would be told, one of its owner's face-down Values is revealed instead. With none face down, it's told as usual **[ruling]**. Formerly "death-defiant" (Nero, 2026-10-22) |
| **inspiring** | when it wins a fight, draw 1 card (Nero, 2026-10-22) |
| **inoffensive** | −1 when attacking, the opposite of brave (Nero, 2026-10-22) |
| **stealth** | can't be attacked until your next turn (Nero, 2026-10-22). It still counts as imagined, so it still blocks direct attacks **[ruling]** |
| **sneaky** | can attack the player even while the opponent imagines Entities, unless one of them is a defender (Nero, 2026-10-22) |
| **dual-striker** | can attack twice each turn (Nero, 2026-10-22) |

**Retired** **[ruling]**: ethereal, dual-guarder, doomed and sure gamble. Only the old unnumbered Figma drafts used them and no card in the game does. A future card that needs one defines it then, in one line like the traits above. "resonant" is gone: card texts say "Music" instead (Nero, 2026-10-22).

## 11. Decks
- Starter decks: **20 main cards** (about 15 Entities, 3 or 4 Words and up to 2 Relics) plus a 10-card Subconscious.
- **Deck building** (Nero, 2026-10-22): **30 cards**, at most **2 copies** of any card: a **20-card main deck** plus a **10-card Subconscious**. Which cards go in the Subconscious is a deck-building choice, fixed before the game (Nero, 2026-10-22). Your 5 Values are set from your opening draw (section 4b). Domains per deck: leaning **1** **[to confirm]**. The card pool will grow, so it doesn't limit these rules.
- **5 Heart-marked cards** per deck (Nero, 2026-10-22).
- **Star budget** (Nero, 2026-12-07): the 20-card main deck holds at most **20 stars** in all (1 a card on average). Stars only score when a card is flipped, so they are the price of a card: a 2-star card has to be paid for with a 0-star one. The Subconscious has no budget. Why: in 20,000+ simulated games a deck of 2-star commons won 94% of its games. Balance report: `docs/balance-2026-12.md`.

## 12. Rulings and timing (v0.5) **[ruling]**
Answers for the moments the sections above don't settle. The app plays all of them.

**A fight, step by step**
1. The attacker names its Entity and the target (section 9). If either fighter leaves the field before the cards are flipped, the fight is called off.
2. **Fight window:** the attacker, then the defender, may play one Whisper and use "before a fight" abilities. Then each chooses sure hit or flip (the attacker first; in paper, choose face down and reveal together).
3. Flip. Surges flip more (section 9).
4. **Dares** (section 9, 3b), the attacker first.
5. Score: bonuses, the +3 cap, ☾ Eclipse, the tie rule.
6. **Results, in this order:** the loser is told (or shielded, or an "instead" happens); a Story laid bare reaches the Essence; "when told" text; Memories that touch; a failed Dare's price; "when it wins" draws (inspiring); then "after a fight" card text. The game ends the moment a Heart is reached: nothing after it happens.
7. Flipped cards go to the bottom of Memories. Fight-only bonuses end.

**When an Entity would be told**
1. "Can't be told" and ◈ Shield come first: it stays, and nothing replaces anything.
2. Otherwise at most **one** "instead" applies: the card's own text first (Kurogane), then timeless.
3. Otherwise it's told (section 6): a Story laid bare reaches the Essence, then "when told" text happens.

**Other questions**
- **Defender and stealth:** a stealth defender can't be targeted, so your other Entities can be attacked; it still stops sneaky direct attacks, like any defender.
- **Dual-striker** may attack the same target twice, or the player twice when a direct attack is allowed.
- **Values drawn from the Essence** (section 8b, step 2) leave it: they don't count as revealed for your Scape, and the Heart is reached once no face-down Value is left.
- **A swapped-in Value** stays face up, so it counts as revealed (your Scape stays awake).
- **Running out mid-fight:** if your Memories are empty when you must flip, your Subconscious becomes your Memories first (section 8b).

## App house rules for set 1 **[to confirm]**
The app had to pick these where the rulebook is silent (Self-iteration thread, 2026-10-22):
1. A Word's "Echo:" part happens when it lands after another Word in the same Chant. Kazuki's "when you Echo" uses the same moment.
2. Terra Harmonia's "before a fight" ability uses the Whisper fight window (section 7; decided by Nero 2026-12-07 for Whispers).
3. Harmony of Healing and Fallen's Shield stop hits (Heart hits included), but not reveals a player pays for themselves (Devil Drinker, timeless, Kurogane, the Shield's own end-of-turn reveal).
4. Stealth lasts until its owner's next turn.
5. Luna Harmonia can start a new Story on a turn you imagined a Chapter 2+ Entity.
6. Forgotten Voice: Aria and Sakura Blossom Call put the remembered Entity on top of a Story, ignoring Chapter order.
7. Axel Ironheart: "play it" means Metal Saxophone (SOFA-132, launch wave) is equipped to his own Story, replacing a Relic there; then you forget 1 card.

## Still open
- The Scape: the rest of its rules, and its perks card by card.
- Domains per deck (1 or 2).
- Balance (for the balance threads, rules lab 2026-12-07): going first wins about 45%. Fate wins about 70% across the starter pairings with the Dare on, and about 59% with it off. The Observatory's 2-card Dare accounts for about 10 points of that (62% with a 1-card Dare). Details in [rules-lab.md](rules-lab.md). Since then the balance pass made the Observatory's Dare flip 1 card (it draws 1 when the Dare wins) and set the 20-star budget; under v0.5 every stock deck wins 45 to 58% ([balance-2026-12.md](balance-2026-12.md)).
- Solved by the lab: games now reach the Heart in about 98% of decided games and last about 13 turns. The winner keeps about 3.3 of 5 Values face down. Touch and laid-bare Stories cause about half of the hits that end a game.

## Changes in v0.4 (2026-12-04)
| v0.3 | v0.4 | Why |
|---|---|---|
| The fight is settled as soon as the cards are shown | **The Dare**: a flipper who isn't winning may flip one more card; if it still doesn't win, one of its Values is revealed | Push-your-luck: one more decision at the most tense moment, a reason to flip instead of taking the sure hit, and more Values revealed (games were ending with most Values still face down) |
| The Scape was a mock-up | **Scapes**: one home card per player, an always-on perk and an awakened perk at 3+ Values revealed; one per Domain for now | Each deck gets a home and a voice, and the player who is behind gets a visible comeback |

Simulated on 2026-12-07 (rules lab, 1,500 games each): the Dare shortens games from about 14 to 13 turns and lifts Fate from about 59% to 70%. Scapes on their own shift Music down and Nature up.

## Changes in v0.6 (2026-12-07, Value pick thread)
| v0.5 | v0.6 | Why |
|---|---|---|
| Choose any 5 cards of your 20-card deck as Values, then draw 5 (second player 6) | **Draw 10 (second player 11), set 5 face down as Values, keep the rest as your hand** (Nero, 2026-12-07) | Choosing from the whole deck had one answer: hide the high Chapters. Now every Value you hide is a card you don't start with |

Tested in the values lab (`src/game/values-lab.test.ts`, 63,360 bot games over all 66 pairings of the 12 stock decks). Win rate of a pick against the bot's careful pick:

| Setup | hide high Chapters | hide 0-star cards | random pick | hide Chapter 1s | decks (bot vs bot) |
|---|---|---|---|---|---|
| v0.5: choose any 5 of 20 | 53% | 54% | 46% | 32% | 34–72% |
| **v0.6: draw 10, split 5 / 5** | 47% | 48% | 48% | 27% | 37–61% |
| Look at the top 8, choose 5 | 54% | 53% | 50% | 44% | 41–56% |
| Random: top 5 of the deck, no choice | – | – | – | – | 45–60% |

## Changes in v0.5 (2026-12-07, Rules thread)
| v0.4 | v0.5 | Why |
|---|---|---|
| timeless and Kurogane reveal a Value even with none face down, so they reach their own Heart | They only work while a face-down Value is left; otherwise the Entity is told | It ended 14% of lab games, as a self-inflicted loss nobody would choose. Fate (Kurogane, Prima) gains 1 to 2 points |
| A Surge chain adds at most 5 flips; flipped cards could come round again | Flipped cards stay on the table until the fight ends; a fight never flips a card twice | Matches paper play, no number to remember |
| The Dare order was only described for a tie | Whoever isn't winning and hasn't Dared may Dare, attacker first | What the app already did, now written down |
| Flipping 0 cards (starless on Fate 1) was allowed, then Dare | It takes its sure hit | Closes a loophole: "flip nothing, then Dare" |
| The cap and Eclipse didn't say what happens to penalties | They work on the total; a negative total always stays | Same as the app |
| Four traits [open] | Retired until a card needs them | No card uses them |
| Timing spread over the sections | Section 12: a fight step by step, and the order when an Entity would be told | One place to look |
| Whispers could be played any time (2026-10-22) | Only in a fight, in the fight window, one per player per fight (Nero, 2026-12-07) | One window, nothing to answer mid-turn; every Whisper works in a fight. Same as the app |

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

Rules lab, v0.5 (2026-12-07): see "Still open" and [rules-lab.md](rules-lab.md). Older: latest simulation before v0.4 (v2.6: Hearts with 5 per deck, Stories laid bare, second player draws 6; 1000 games): Music 44%, Fate 53%, first player 49%, games last about 16 turns, the winner keeps 3.6 of 5 Values face down, about 2 touches per game. Earlier v2 runs: Music 46–50%, Fate 49–54%, first player 52–53%, 16–17 turns. Details in [../self-iteration/rules-v2.md](../self-iteration/rules-v2.md).
