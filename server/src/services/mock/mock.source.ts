import { HttpError } from '../../middleware/errorHandler.js';
import type { TitleSource } from '../catalog/types.js';
import { MOCK_ROWS, allMockTitles, findMockDetails } from './fixtures.js';

/** A title source that serves the built-in sample catalogue. */
export function createMockSource(): TitleSource {
  return {
    async getRow(key) {
      return MOCK_ROWS[key];
    },
    async search(query) {
      const q = query.toLowerCase();
      return allMockTitles().filter((t) => t.title.toLowerCase().includes(q));
    },
    async getDetails(type, id) {
      const details = findMockDetails(type, id);
      if (!details) throw new HttpError(404, 'NOT_FOUND', 'Title not found');
      return details;
    },
  };
}
