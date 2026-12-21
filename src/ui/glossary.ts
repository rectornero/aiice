// Every word the table uses, in one or two plain lines (rulebook v0.5). Shared by the "?" sheet on the table,
// the How to play screen and the tooltips, so the wording stays the same everywhere.

export interface Term { term: string; text: string; icon?: string }
export interface TermGroup { title: string; terms: Term[] }

export const GLOSSARY: TermGroup[] = [
  {
    title: 'Winning',
    terms: [
      { term: 'Essence', text: 'Your 5 face-down Values, then your Heart. Each hit on it reveals one Value.' },
      { term: 'Value', text: 'A card of yours in your Essence. Revealed Values stay; once per turn, in your Main step, you can swap one with a card in your Thoughts.' },
      { term: 'Heart', icon: '♥', text: 'Not a card: the hit after your last Value is revealed. Reach the opponent\'s Heart to win.' },
      { term: 'Reach the Essence', text: 'Three ways: attack a player who imagines no Entity, win an attack with a ♥ card flipped, or lay a Story bare.' },
    ],
  },
  {
    title: 'Your zones',
    terms: [
      { term: 'Thoughts', text: 'Your hand.' },
      { term: 'Memories', text: 'Your deck. You draw from the top and flip from the top in fights.' },
      { term: 'Stories', text: 'Up to 3 piles of Entities on your side. Only the top Entity is imagined (in play).' },
      { term: 'Chant', text: 'Your row of up to 3 Words. The third Word completes it, and the row is cleared.' },
      { term: 'Reverie', text: 'Your discard pile. Forgotten cards go here.' },
      { term: 'Subconscious', text: 'Your 10-card extra deck. It becomes your Memories when they run out. After that, each draw takes a Value.' },
      { term: 'Scape', text: 'Your home card. One perk always, a second one (awakened) once 3 of your Values are revealed.' },
    ],
  },
  {
    title: 'Cards',
    terms: [
      { term: 'Entity', text: 'Blue. Fights for you. Imagine a Chapter 1 to start a Story, then put the next Chapter on top.' },
      { term: 'Chapter', text: 'The number in an Entity\'s top-right corner: its place in a Story. Higher Chapters are stronger. Each Story moves once per turn.' },
      { term: 'Word', text: 'Green. Add one per turn to your Chant. Its effect happens when it lands.' },
      { term: 'Echo', text: 'A Word\'s top-right number. Echo 2 needs 1 Word already in your Chant, Echo 3 needs 2.' },
      { term: 'Whisper', text: 'A Word you can also play during a fight, before choosing sure hit or flip. It doesn\'t join your Chant.' },
      { term: 'Relic', text: 'Gold. Equip it to one of your Stories: it powers whichever Entity is on top. One per Story.' },
      { term: 'Fate stars', icon: '★', text: 'At the top edge of every card. They count when the card is flipped in a fight.' },
      { term: 'On entrance', icon: '◆', text: 'Blue diamond: happens once, when the card lands.' },
      { term: 'Activated', icon: '◆', text: 'Orange diamond: you choose when to use it. "1/game" means once per game.' },
    ],
  },
  {
    title: 'Fights',
    terms: [
      { term: 'Sure hit', text: 'A fixed total printed on the Entity. Wins ties against a flip.' },
      { term: 'Flip', text: 'Turn over as many cards from your Memories as the Entity\'s Fate and add up their ★. A fight never flips the same card twice. With 0 cards to flip, the Entity takes its sure hit.' },
      { term: 'Bonus', text: 'A +N from cards, Words, Relics or traits. Always listed in the fight. At most +3 counts per fighter.' },
      { term: 'Told', text: 'A beaten Entity turns face down under its Story (✕) and the Chapter below comes back. A lone Chapter 1 is forgotten.' },
      { term: 'Laid bare', text: 'Beat the last face-up Entity of a Story that has told Chapters: the Story empties and reaches its owner\'s Essence.' },
      { term: 'Dare', text: 'After the flips, if you flipped and aren\'t winning, flip one more card. Still not winning? One of your Values is revealed. Once per fighter, attacker first; the other side can answer with its own Dare.' },
      { term: 'Heart mark', icon: '♥', text: 'Flipped by an attacker who wins: the win also reaches the opponent\'s Essence.' },
      { term: 'Eclipse', icon: '☾', text: 'Flipped: cancels the opponent\'s bonuses this fight (not a sure hit\'s). Penalties still count.' },
      { term: 'Surge', icon: '⚡', text: 'Flipped: flip one more card. Chains stop when you run out of cards.' },
      { term: 'Shield', icon: '◈', text: 'Flipped: your Entity can\'t be told this fight, even if it loses.' },
    ],
  },
  {
    title: 'Traits',
    terms: [
      { term: 'brave', text: '+1 when attacking.' },
      { term: 'charming', text: '+1 when defending.' },
      { term: 'defender', text: 'While you imagine one, the opponent must attack a defender. A defender flips 1 more card while defending.' },
      { term: 'fated', text: 'Flips one more card.' },
      { term: 'starless', text: 'Flips one fewer card. Wears off at the end of its owner\'s turn.' },
      { term: 'timeless', text: 'When it would be told, its owner reveals a face-down Value instead. With none face down, it\'s told as usual.' },
      { term: 'inspiring', text: 'Draw 1 when it wins a fight.' },
      { term: 'inoffensive', text: '−1 when attacking.' },
      { term: 'pacifist', text: 'Can\'t attack.' },
      { term: 'stealth', text: 'Can\'t be attacked until its owner\'s next turn. Still blocks direct attacks.' },
      { term: 'sneaky', text: 'Can attack the player directly unless they imagine a defender.' },
      { term: 'dual-striker', text: 'Can attack twice a turn.' },
    ],
  },
]

const BY_TERM = new Map(GLOSSARY.flatMap((g) => g.terms).map((t) => [t.term.toLowerCase(), t.text]))

/** The one-line meaning of a word, for title= tooltips. */
export function define(term: string): string {
  return BY_TERM.get(term.toLowerCase()) ?? ''
}
