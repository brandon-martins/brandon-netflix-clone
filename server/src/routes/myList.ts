import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { HttpError } from '../middleware/errorHandler.js';
import { parseInput } from '../middleware/validate.js';
import type { ListItem, MyListRepo } from '../repositories/types.js';
import type { CatalogService } from '../services/catalog/catalog.service.js';

/** The most titles one account can save; guests get a lower cap to bound storage. */
export const MAX_LIST_ITEMS = { guest: 50, user: 500 } as const;

const mediaType = z.enum(['movie', 'tv']);
const addBody = z.object({ tmdbId: z.number().int().positive(), mediaType });
const removeParams = z.object({ mediaType, tmdbId: z.coerce.number().int().positive() });

/** Same shape as a title card on the client, so saved titles render like any other. */
const present = (item: ListItem) => ({
  id: item.tmdbId,
  mediaType: item.mediaType,
  title: item.title,
  posterPath: item.posterPath,
  backdropPath: item.backdropPath,
  addedAt: item.addedAt.toISOString(),
});

/** Builds the My List router. Every route needs a signed-in user. */
export function createMyListRouter(
  myList: MyListRepo,
  catalog: CatalogService,
  requireAuth: RequestHandler,
) {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    res.json({ items: (await myList.list(req.user!.id)).map(present) });
  });

  router.post('/', async (req, res) => {
    const { tmdbId, mediaType: type } = parseInput(addBody, req.body);
    const user = req.user!;
    // Look the title up on the server so clients cannot save made-up titles.
    const details = await catalog.getDetails(type, tmdbId);
    const maxItems = user.isGuest ? MAX_LIST_ITEMS.guest : MAX_LIST_ITEMS.user;

    const result = await myList.add(
      user.id,
      {
        tmdbId,
        mediaType: type,
        title: details.title,
        posterPath: details.posterPath,
        backdropPath: details.backdropPath,
      },
      { expiresAt: user.expiresAt, maxItems },
    );

    if (result.status === 'full' || !result.item) {
      throw new HttpError(
        403,
        'LIST_FULL',
        `Your list is full (${maxItems} titles). Remove something to add more.`,
      );
    }
    res.status(result.status === 'created' ? 201 : 200).json({ item: present(result.item) });
  });

  // The media type is part of the path because a movie and a show can share the same TMDB id.
  router.delete('/:mediaType/:tmdbId', async (req, res) => {
    const { mediaType: type, tmdbId } = parseInput(removeParams, req.params);
    const removed = await myList.remove(req.user!.id, type, tmdbId);
    if (!removed) throw new HttpError(404, 'NOT_FOUND', 'That title is not in your list');
    res.status(204).end();
  });

  return router;
}
