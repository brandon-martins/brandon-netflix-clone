import {
  ROW_KEYS,
  type MediaType,
  type RowKey,
  type TitleDetails,
  type TitleSummary,
} from '../catalog/types.js';

/**
 * Deterministic sample catalogue used when USE_MOCK_DATA=true and in tests.
 * All titles, people and overviews are invented. Images are null, so the UI must show placeholders.
 */
const ADJECTIVES = [
  'Midnight',
  'Silent',
  'Crimson',
  'Last',
  'Hidden',
  'Neon',
  'Broken',
  'Golden',
  'Distant',
  'Electric',
  'Paper',
  'Velvet',
];
const NOUNS = [
  'Harbor',
  'Signal',
  'Garden',
  'Empire',
  'Orbit',
  'Letters',
  'Frontier',
  'Echo',
  'Station',
  'Lantern',
  'Archive',
  'Tide',
];
const FIRST = ['Ava', 'Jonas', 'Mira', 'Theo', 'Lena', 'Kofi', 'Sana', 'Marco'];
const LAST = [
  'Okoye',
  'Lindqvist',
  'Barros',
  'Nakamura',
  'Moreau',
  'Haddad',
  'Whitlock',
  'Dlamini',
];

const GENRE: Record<RowKey, { id: number; name: string }> = {
  originals: { id: 18, name: 'Drama' },
  trending: { id: 53, name: 'Thriller' },
  'top-rated': { id: 18, name: 'Drama' },
  action: { id: 28, name: 'Action' },
  comedy: { id: 35, name: 'Comedy' },
  horror: { id: 27, name: 'Horror' },
  romance: { id: 10749, name: 'Romance' },
  documentaries: { id: 99, name: 'Documentary' },
};

const ROW_SIZE = 14;

function makeSummary(rowIndex: number, i: number, mediaType: MediaType): TitleSummary {
  const title = `${ADJECTIVES[(i + rowIndex) % ADJECTIVES.length]} ${NOUNS[(i * 5 + rowIndex) % NOUNS.length]}`;
  return {
    id: 1000 + rowIndex * 100 + i,
    mediaType,
    title,
    overview: `A sample overview for "${title}". This is invented placeholder text used while the app runs on mock data.`,
    posterPath: null,
    backdropPath: null,
    releaseYear: 1998 + ((i * 3 + rowIndex) % 28),
    rating: Math.round((6 + ((i * 7 + rowIndex) % 38) / 10) * 10) / 10,
  };
}

function buildRows(): Record<RowKey, TitleSummary[]> {
  const rows = {} as Record<RowKey, TitleSummary[]>;
  ROW_KEYS.forEach((key, rowIndex) => {
    rows[key] = Array.from({ length: ROW_SIZE }, (_, i) => {
      const mediaType: MediaType =
        key === 'originals' ? 'tv' : key === 'trending' && i % 2 === 1 ? 'tv' : 'movie';
      return makeSummary(rowIndex, i, mediaType);
    });
  });
  return rows;
}

/** Sample titles for every row. */
export const MOCK_ROWS = buildRows();

/** Which row each item first appears in, so details can pick a sensible genre. */
const ALL = ROW_KEYS.flatMap((key) => MOCK_ROWS[key].map((item) => ({ key, item })));

/** Returns every distinct sample title, for search. */
export function allMockTitles(): TitleSummary[] {
  const seen = new Set<string>();
  return ALL.filter(({ item }) => {
    const id = `${item.mediaType}:${item.id}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map(({ item }) => item);
}

/** Returns sample details for a title, or null if it does not exist. */
export function findMockDetails(type: MediaType, id: number): TitleDetails | null {
  const found = ALL.find(({ item }) => item.mediaType === type && item.id === id);
  if (!found) return null;
  const { key, item } = found;
  return {
    ...item,
    tagline: `Every story has a ${NOUNS[id % NOUNS.length].toLowerCase()}.`,
    genres: [GENRE[key]],
    runtimeMinutes: type === 'movie' ? 88 + (id % 55) : 42 + (id % 20),
    cast: Array.from({ length: 5 }, (_, n) => ({
      id: id * 10 + n,
      name: `${FIRST[(id + n) % FIRST.length]} ${LAST[(id * 3 + n) % LAST.length]}`,
      character: `Character ${n + 1}`,
      profilePath: null,
    })),
    trailerKey: null,
  };
}
