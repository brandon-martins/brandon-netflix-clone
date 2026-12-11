import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SITE = 'https://nightreel.brandonmartins.co.za';

const read = (path: string, encoding: 'utf8' | 'latin1' = 'utf8') =>
  readFileSync(new URL(path, import.meta.url), encoding);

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
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  it('points previews and search engines at the live address', () => {
    expect(html).toContain(`property="og:url" content="${SITE}/"`);
    expect(html).toContain(`property="og:image" content="${SITE}/og-image.jpg"`);
    expect(html).toContain(`rel="canonical" href="${SITE}/"`);
    // Read as latin1 so each byte is one character: a JPEG starts with FF D8.
    expect(read('../public/og-image.jpg', 'latin1').startsWith('\u00ff\u00d8')).toBe(true);
  });

  it('lets crawlers in but keeps them off the API', () => {
    const robots = read('../public/robots.txt');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(read('../public/sitemap.xml')).toContain(`<loc>${SITE}/</loc>`);
  });
});
