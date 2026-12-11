import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('search and link-preview basics', () => {
  const html = read('../index.html');

  it('has a title and description for search results', () => {
    expect(html).toMatch(/<title>Nightreel<\/title>/);
    expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]{50,}"/);
  });

  it('has the Open Graph tags that link previews read', () => {
    for (const property of ['og:type', 'og:site_name', 'og:title', 'og:description']) {
      expect(html).toContain(`property="${property}"`);
    }
    expect(html).toContain('name="twitter:card"');
  });

  it('lets crawlers in but keeps them off the API', () => {
    const robots = read('../public/robots.txt');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
  });
});
