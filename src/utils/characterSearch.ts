/**
 * Character picker search / sort helpers (no external dependencies).
 * - Korean 가나다 order
 * - Hangul initial-consonant (초성) queries: ㅇㅁ -> 엠마
 * - Mixed queries: 데ㅂ -> 데비, 마ㄹ -> 마를렌
 * - Korean/English substring search, ignoring spaces and punctuation
 */

const HANGUL_BASE = 0xac00;
const HANGUL_LAST = 0xd7a3;
const HANGUL_SYLLABLE_BLOCK_SIZE = 588;
const INITIALS = Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
const CANONICAL_INITIALS = Array.from('ᄀᄁᄂᄃᄄᄅᄆᄇᄈᄉᄊᄋᄌᄍᄎᄏᄐᄑᄒ');
const COLLATOR = new Intl.Collator('ko-KR', {
  usage: 'sort',
  sensitivity: 'base',
  numeric: true,
});

// Includes standard spaces, punctuation, and symbols such as & or ·.
const IGNORE_FOR_SEARCH = /[\s\p{P}\p{S}]/gu;

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFC')
    .toLocaleLowerCase('ko-KR')
    .replace(/[\u1100-\u1112]/g, (letter) => {
      const index = CANONICAL_INITIALS.indexOf(letter);
      return index < 0 ? letter : INITIALS[index];
    })
    .replace(IGNORE_FOR_SEARCH, '');
}

function initialOf(char: string): string | null {
  const code = char.charCodeAt(0);
  if (code < HANGUL_BASE || code > HANGUL_LAST) return null;
  return INITIALS[Math.floor((code - HANGUL_BASE) / HANGUL_SYLLABLE_BLOCK_SIZE)];
}

/**
 * The typed consonant may match either a precomposed Korean syllable
 * with that initial, or the literal consonant character.
 */
function characterMatches(textChar: string, queryChar: string): boolean {
  if (textChar === queryChar) return true;
  if (!INITIALS.includes(queryChar)) return false;
  return initialOf(textChar) === queryChar;
}

function matchesNormalizedName(normalizedName: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (normalizedQuery.length > normalizedName.length) return false;

  // Start at any position, so ㄹㄹ matches the suffix of 데비&마를렌.
  for (let start = 0; start <= normalizedName.length - normalizedQuery.length; start++) {
    let matches = true;
    for (let offset = 0; offset < normalizedQuery.length; offset++) {
      if (!characterMatches(normalizedName[start + offset], normalizedQuery[offset])) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
}

/**
 * `getNames` must return the Korean display name first, optionally followed
 * by other searchable names, such as the English name.
 * Returns a fresh array and never mutates `characters`.
 */
export function searchAndSortCharacters<T>(
  characters: readonly T[],
  keyword: string,
  getNames: (character: T) => readonly (string | null | undefined)[],
): T[] {
  const query = normalizeSearchText(keyword.trim());

  const entries = characters.map((character, index) => {
    const names = getNames(character).filter((name): name is string => Boolean(name?.trim()));
    return {
      character,
      index,
      sortName: names[0] ?? '',
      searchable: names.map(normalizeSearchText),
    };
  });

  return entries
    .filter((entry) =>
      !query || entry.searchable.some((name) => matchesNormalizedName(name, query)),
    )
    .sort((a, b) => COLLATOR.compare(a.sortName, b.sortName) || a.index - b.index)
    .map((entry) => entry.character);
}
