import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { MAX_LIST_ITEMS } from '../src/routes/myList.js';
import { MOCK_ROWS } from '../src/services/mock/fixtures.js';
import { makeApp } from './helpers.js';

async function signedInAgent(app = makeApp(), email = 'a@example.com') {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ email, password: 'a-good-password' });
  return agent;
}

const first = MOCK_ROWS.action[0]!;
const second = MOCK_ROWS.action[1]!;

describe('My List', () => {
  it('requires sign-in for every route', async () => {
    const app = makeApp();
    expect((await request(app).get('/api/my-list')).status).toBe(401);
    expect(
      (await request(app).post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' }))
        .status,
    ).toBe(401);
    expect((await request(app).delete(`/api/my-list/movie/${first.id}`)).status).toBe(401);
  });

  it('starts empty, adds a title, lists it, and removes it', async () => {
    const agent = await signedInAgent();
    expect((await agent.get('/api/my-list')).body.items).toEqual([]);

    const added = await agent.post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' });
    expect(added.status).toBe(201);
    expect(added.body.item).toMatchObject({ id: first.id, mediaType: 'movie', title: first.title });

    const listed = await agent.get('/api/my-list');
    expect(listed.body.items).toHaveLength(1);
    expect(listed.body.items[0].title).toBe(first.title);

    expect((await agent.delete(`/api/my-list/movie/${first.id}`)).status).toBe(204);
    expect((await agent.get('/api/my-list')).body.items).toEqual([]);
  });

  it('is idempotent: adding twice keeps one copy', async () => {
    const agent = await signedInAgent();
    await agent.post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' });
    const again = await agent.post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' });
    expect(again.status).toBe(200);
    expect((await agent.get('/api/my-list')).body.items).toHaveLength(1);
  });

  it('lists the most recently added title first', async () => {
    const agent = await signedInAgent();
    await agent.post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' });
    await new Promise((r) => setTimeout(r, 5));
    await agent.post('/api/my-list').send({ tmdbId: second.id, mediaType: 'movie' });
    const ids = (await agent.get('/api/my-list')).body.items.map((i: { id: number }) => i.id);
    expect(ids).toEqual([second.id, first.id]);
  });

  it('404s when removing something that is not in the list', async () => {
    const agent = await signedInAgent();
    const res = await agent.delete(`/api/my-list/movie/${first.id}`);
    expect(res.status).toBe(404);
  });

  it('refuses titles that do not exist and invalid input', async () => {
    const agent = await signedInAgent();
    expect(
      (await agent.post('/api/my-list').send({ tmdbId: 999999, mediaType: 'movie' })).status,
    ).toBe(404);
    for (const body of [
      {},
      { tmdbId: 'abc', mediaType: 'movie' },
      { tmdbId: first.id, mediaType: 'book' },
      { tmdbId: -1, mediaType: 'tv' },
    ]) {
      expect((await agent.post('/api/my-list').send(body)).status).toBe(400);
    }
    expect((await agent.delete('/api/my-list/book/1')).status).toBe(400);
  });

  it('keeps every user’s list private', async () => {
    const app = makeApp();
    const alice = await signedInAgent(app, 'alice@example.com');
    const bob = await signedInAgent(app, 'bob@example.com');
    await alice.post('/api/my-list').send({ tmdbId: first.id, mediaType: 'movie' });
    expect((await bob.get('/api/my-list')).body.items).toEqual([]);
    expect((await bob.delete(`/api/my-list/movie/${first.id}`)).status).toBe(404);
    expect((await alice.get('/api/my-list')).body.items).toHaveLength(1);
  });

  it('works for guests, but caps a guest list at 50 titles', async () => {
    const app = makeApp();
    const guest = request.agent(app);
    await guest.post('/api/auth/guest');

    const titles = Object.values(MOCK_ROWS)
      .flat()
      .filter(
        (t, i, all) => all.findIndex((o) => o.id === t.id && o.mediaType === t.mediaType) === i,
      );
    expect(titles.length).toBeGreaterThan(MAX_LIST_ITEMS.guest + 1);

    for (const t of titles.slice(0, MAX_LIST_ITEMS.guest)) {
      expect(
        (await guest.post('/api/my-list').send({ tmdbId: t.id, mediaType: t.mediaType })).status,
      ).toBe(201);
    }
    const extra = titles[MAX_LIST_ITEMS.guest]!;
    const full = await guest
      .post('/api/my-list')
      .send({ tmdbId: extra.id, mediaType: extra.mediaType });
    expect(full.status).toBe(403);
    expect(full.body.error.code).toBe('LIST_FULL');

    // Re-adding something already saved is still fine at the cap.
    const again = titles[0]!;
    expect(
      (await guest.post('/api/my-list').send({ tmdbId: again.id, mediaType: again.mediaType }))
        .status,
    ).toBe(200);
    // And removing frees up room.
    await guest.delete(`/api/my-list/${titles[1]!.mediaType}/${titles[1]!.id}`);
    expect(
      (await guest.post('/api/my-list').send({ tmdbId: extra.id, mediaType: extra.mediaType }))
        .status,
    ).toBe(201);
  });
});
