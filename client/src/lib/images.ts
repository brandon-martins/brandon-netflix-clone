const BASE = 'https://image.tmdb.org/t/p';

/** The TMDB image widths the client uses. */
export type ImageSize = 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280';

/** Build an image URL for a TMDB path at a given size. Returns null when there is no image. */
export function imageUrl(path: string | null | undefined, size: ImageSize): string | null {
  return path ? `${BASE}/${size}${path}` : null;
}

/** Build a `srcset` string from [size, width-in-px] pairs. */
export function imageSrcSet(
  path: string | null | undefined,
  sizes: readonly (readonly [ImageSize, number])[],
): string | undefined {
  if (!path) return undefined;
  return sizes.map(([size, width]) => `${imageUrl(path, size)} ${width}w`).join(', ');
}

/** A stable, pleasant gradient for titles that have no artwork. */
export function placeholderGradient(id: number): string {
  const hue = (id * 47) % 360;
  return `linear-gradient(135deg, hsl(${hue} 45% 22%), hsl(${(hue + 40) % 360} 55% 10%))`;
}
