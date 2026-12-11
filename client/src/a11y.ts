import axe from 'axe-core';

/**
 * Run the axe accessibility engine over rendered output and fail with a readable list.
 * Colour contrast is skipped because jsdom has no layout engine; it is covered separately by
 * styles/contrast.test.ts, which checks the design tokens.
 */
export async function expectNoA11yViolations(root: Element = document.body) {
  const results = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } });
  const found = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
  );
  if (found.length > 0) {
    throw new Error(`Accessibility violations found:\n${found.join('\n')}`);
  }
}
