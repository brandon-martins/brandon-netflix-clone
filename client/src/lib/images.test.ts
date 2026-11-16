import { describe, expect, it } from 'vitest';
import { imageSrcSet, imageUrl, placeholderGradient } from './images';

describe('images', () => {
  it('builds a sized URL and handles missing images', () => {
    expect(imageUrl('/abc.jpg', 'w342')).toBe('https://image.tmdb.org/t/p/w342/abc.jpg');
    expect(imageUrl(null, 'w342')).toBeNull();
    expect(imageSrcSet(undefined, [['w185', 185]])).toBeUndefined();
  });

  it('builds a srcset with widths', () => {
    expect(
      imageSrcSet('/a.jpg', [
        ['w185', 185],
        ['w500', 500],
      ]),
    ).toBe(
      'https://image.tmdb.org/t/p/w185/a.jpg 185w, https://image.tmdb.org/t/p/w500/a.jpg 500w',
    );
  });

  it('gives each title a stable gradient', () => {
    expect(placeholderGradient(5)).toBe(placeholderGradient(5));
    expect(placeholderGradient(5)).not.toBe(placeholderGradient(6));
  });
});
