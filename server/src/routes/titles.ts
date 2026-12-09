import { Router } from 'express';
import { z } from 'zod';
import { parseInput } from '../middleware/validate.js';
import type { CatalogService } from '../services/catalog/catalog.service.js';
import { ROW_KEYS } from '../services/catalog/types.js';

const rowParams = z.object({ rowKey: z.enum(ROW_KEYS) });
const searchQuery = z.object({ q: z.string().trim().min(1).max(100) });
const detailsParams = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.coerce.number().int().positive(),
});

/** Routes for rows, the featured title, search and title details. */
export function createTitlesRouter(catalog: CatalogService) {
  const router = Router();

  // Fixed paths are declared before `/:type/:id` so they are never mistaken for it.
  router.get('/rows/:rowKey', async (req, res) => {
    const { rowKey } = parseInput(rowParams, req.params);
    res.json(await catalog.getRow(rowKey));
  });

  router.get('/featured', async (_req, res) => {
    res.json(await catalog.getFeatured());
  });

  router.get('/search', async (req, res) => {
    const { q } = parseInput(searchQuery, req.query);
    res.json(await catalog.search(q));
  });

  router.get('/:type/:id', async (req, res) => {
    const { type, id } = parseInput(detailsParams, req.params);
    res.json(await catalog.getDetails(type, id));
  });

  return router;
}
