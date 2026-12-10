import { describe, expect, it } from 'vitest';
import { normalizeDetails, normalizeSummary } from '../src/services/catalog/normalize.js';
import { pickRandom } from '../src/services/catalog/random.js';

describe('normalizeSummary', () => {
  it('uses `title` for movies and `name` for shows', () => {
    expect(normalizeSummary({ id: 1, title: 'A Movie' }, 'movie')?.title).toBe('A Movie');
    expect(normalizeSummary({ id: 2, name: 'A Show' }, 'tv')?.title).toBe('A Show');
  });

  it('falls back to the original name, then to "Untitled"', () => {
    expect(normalizeSummary({ id: 3, original_name: 'Orig' }, 'tv')?.title).toBe('Orig');
    expect(normalizeSummary({ id: 4 }, 'movie')?.title).toBe('Untitled');
  });

  it('reads the year from either date field', () => {
    expect(normalizeSummary({ id: 1, release_date: '2019-05-01' }, 'movie')?.releaseYear).toBe(
      2019,
    );
    expect(normalizeSummary({ id: 2, first_air_date: '2021-01-09' }, 'tv')?.releaseYear).toBe(2021);
    expect(normalizeSummary({ id: 3 }, 'movie')?.releaseYear).toBeNull();
  });

  it('prefers the API media type, and skips people and unknown items', () => {
    expect(normalizeSummary({ id: 1, media_type: 'tv', name: 'X' }, 'movie')?.mediaType).toBe('tv');
    expect(normalizeSummary({ id: 2, media_type: 'person', name: 'Someone' })).toBeNull();
    expect(normalizeSummary({ title: 'No id' }, 'movie')).toBeNull();
  });

  it('keeps missing images as null and ignores zero ratings', () => {
    const item = normalizeSummary({ id: 1, vote_average: 0 }, 'movie');
    expect(item?.posterPath).toBeNull();
    expect(item?.backdropPath).toBeNull();
    expect(item?.rating).toBeNull();
    expect(normalizeSummary({ id: 2, vote_average: 7.456, vote_count: 10 }, 'movie')?.rating).toBe(
      7.5,
    );
  });
});

describe('normalizeDetails', () => {
  it('picks the official YouTube trailer first and limits the cast', () => {
    const details = normalizeDetails(
      {
        id: 9,
        title: 'Film',
        runtime: 101,
        genres: [{ id: 1, name: 'Drama' }],
        videos: {
          results: [
            { key: 'teaser', site: 'YouTube', type: 'Teaser' },
            { key: 'vimeo', site: 'Vimeo', type: 'Trailer', official: true },
            { key: 'fan', site: 'YouTube', type: 'Trailer', official: false },
            { key: 'official', site: 'YouTube', type: 'Trailer', official: true },
          ],
        },
        credits: {
          cast: Array.from({ length: 20 }, (_, i) => ({ id: i, name: `Actor ${i}` })),
        },
      },
      'movie',
    );
    expect(details?.trailerKey).toBe('official');
    expect(details?.cast).toHaveLength(8);
    expect(details?.runtimeMinutes).toBe(101);
  });

  it('ignores video keys that are not well-formed YouTube ids', () => {
    const details = normalizeDetails(
      {
        id: 3,
        title: 'Film',
        videos: {
          results: [
            {
              key: '"><script>alert(1)</script>',
              site: 'YouTube',
              type: 'Trailer',
              official: true,
            },
            { key: 'a/b?c=d', site: 'YouTube', type: 'Trailer' },
            { key: 'dQw4w9WgXcQ', site: 'YouTube', type: 'Teaser' },
          ],
        },
      },
      'movie',
    );
    expect(details?.trailerKey).toBe('dQw4w9WgXcQ');
    const none = normalizeDetails(
      {
        id: 4,
        title: 'F',
        videos: { results: [{ key: 'bad key', site: 'YouTube', type: 'Trailer' }] },
      },
      'movie',
    );
    expect(none?.trailerKey).toBeNull();
  });

  it('handles a title with no trailer and uses episode runtime for shows', () => {
    const details = normalizeDetails({ id: 5, name: 'Show', episode_run_time: [45] }, 'tv');
    expect(details?.trailerKey).toBeNull();
    expect(details?.runtimeMinutes).toBe(45);
    expect(details?.cast).toEqual([]);
  });
});

describe('pickRandom (regression: original Banner picked index -1)', () => {
  const items = ['a', 'b', 'c'];

  it('never picks outside the list, even at the extremes', () => {
    expect(pickRandom(items, () => 0)).toBe('a');
    expect(pickRandom(items, () => 0.999999)).toBe('c');
    expect(pickRandom(items, () => 1)).toBe('c');
  });

  it('returns undefined for an empty list instead of crashing', () => {
    expect(pickRandom([], () => 0.5)).toBeUndefined();
  });
});
