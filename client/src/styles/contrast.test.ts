import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Vitest blanks every imported .css file, so the stylesheet is read from disk instead. Reading it
// keeps this test tied to the tokens that ship.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.css'), 'utf8');

const tokens = new Map<string, string>(
  [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!]),
);

function token(name: string): string {
  const hex = tokens.get(name);
  if (!hex) throw new Error(`The colour token "${name}" is missing from index.css.`);
  return hex;
}

// Linearise each sRGB channel, then weight it as defined by WCAG 2.2 for relative luminance.
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter! + 0.05) / (darker! + 0.05);
}

// WCAG AA asks for 4.5:1 for normal text, and every pair below is used for text this small.
const AA_TEXT = 4.5;

const pairs: [foreground: string, background: string, use: string][] = [
  ['ink', 'surface', 'body text'],
  ['ink', 'surface-raised', 'text on cards and alerts'],
  ['ink-muted', 'surface', 'secondary text'],
  ['ink-muted', 'surface-raised', 'secondary text on cards'],
  ['ink', 'accent', 'accent button label'],
  ['ink', 'accent-hover', 'accent button label on hover'],
  ['accent-text', 'surface', 'red text on the page'],
  ['accent-text', 'surface-raised', 'red text on cards'],
  ['error', 'surface', 'error text on the page'],
  ['error', 'surface-raised', 'error text on cards and alerts'],
];

describe('colour contrast', () => {
  it('calculates the ratio correctly', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5);
  });

  it.each(pairs)('%s on %s meets AA (%s)', (foreground, background) => {
    expect(contrastRatio(token(foreground), token(background))).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
