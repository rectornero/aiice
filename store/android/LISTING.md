# Contrary Cards: Google Play listing (draft)

Everything Play Console asks for, ready to paste. Pictures: `icon-512.png` and `feature-graphic.png` here;
phone screenshots are made by `scripts/android/store-shots.cjs` (retake them after any restyle).
Icons and splash in the app come from `scripts/android/make-icons.py`.

## Main store listing

**App name** (max 30): Contrary Cards

**Short description** (max 80):
A card duel of memories and dreams. Reach their Essence, dream their Heart.

**Full description** (max 4000):

> Every card is a memory. Every duel is a way to understand someone.
>
> Contrary Cards is a two-player card game with painted, anime-style art and short, tense duels. Build Stories
> out of Entities, chant Words, and send your memories to reach your rival's Essence: the five secret Values
> they chose at the start. Reveal all five and dream the Heart of their Domain to win.
>
> **Fights for discovery, not damage.** Nothing is destroyed. A beaten Entity is "told": its story is
> understood and stays on the table.
>
> **Luck from the cards, not dice.** Every fight flips cards for Fate. Watch for the marks: ♥ Heart,
> ☾ Eclipse, ⚡ Surge and ◈ Shield can turn a duel around in one flip.
>
> **Play your way**
> • Against the bot, at Easy or Normal.
> • Two players on one phone, passing it across the table.
> • Online with a friend: share a room code and play.
>
> **Build your deck**
> • 60+ cards across Music, Fate and Nature, each with its own art.
> • Starter decks to begin at once, and a deck builder for your own 20-card deck and 10-card Subconscious.
> • A card library with every card and its rules.
>
> **Fair by design**
> • Free. No ads, no loot boxes, no paid chance, no energy timers.
> • Every card is open to every player.
> • No account. Your decks stay on your phone.
>
> Music and sound from Contrary Quest: Starchasers.

**App category**: Game → Card
**Tags** (pick up to 5 in Console): Card, Collectible card game, Strategy, Anime, Two-player / Local multiplayer
**Contact email**: _Nero's choice_ (shown publicly)
**Website** (optional): https://ai-ice.netlify.app
**Privacy policy URL**: https://ai-ice.netlify.app/privacy.html (live once the Android batch merges to `main`)

### Graphics

| Asset | Spec | File |
|---|---|---|
| App icon | 512×512 PNG, 32-bit | `icon-512.png` |
| Feature graphic | 1024×500 PNG/JPG | `feature-graphic.png` |
| Phone screenshots | 2–8, 9:16, 1080×1920 | from `store-shots.cjs`: menu, table, card details, library, victory |
| 7" / 10" tablet screenshots | optional | same script with a tablet viewport, if we want tablet featuring |

## App content (Policy → App content)

- **Privacy policy**: URL above.
- **Ads**: No, the app contains no ads.
- **App access**: All functionality is available without special access (no login).
- **Content rating (IARC questionnaire)**: Game. Violence: none (fights are "duels of understanding", nothing
  is harmed). Fear, sexuality, language, controlled substances, gambling: none. Simulated gambling: no (no
  betting, no chance purchases). User interaction: yes, users can interact online (player names are shared with
  the friend they play; no chat). Shares location: no. Digital purchases: no.
  Expected rating: PEGI 3 / ESRB Everyone, possibly with "Users Interact".
- **Target audience**: 13+ (13–15, 16–17, 18+). Choosing under-13 brings Families policy requirements; skip.
- **News app**: No. **COVID-19 app**: No. **Government app**: No. **Financial features**: None.
- **Data safety**:
  - Collects data: **Yes**, only for online play. Shares data with third parties: **No**.
  - Personal info → **Name** (the player name typed for online play): collected, not shared, optional, purpose
    App functionality.
  - App activity → **Other actions** (deck list and moves of an online match): collected, not shared, required
    for online play, purpose App functionality.
  - Data is encrypted in transit: **Yes**. Users can request deletion: **Yes** (online-match data is deleted
    automatically after 1 day).
  - Nothing else: no location, contacts, device IDs, analytics, crash logs or financial data.

## Release plan

1. Nero creates the Play developer account (personal or organization).
2. Upload `contrary-cards.aab` (from the `android-latest` release, built by `.github/workflows/android-apk.yml`
   once the upload key is in the repo secrets) to **Internal testing** first; turn on Play App Signing.
3. Personal accounts: **Closed testing** with at least 12 testers opted in for 14 days, then apply for
   production access.
4. Production release. Each new upload needs a higher version code; CI uses 100 + the workflow run number.
