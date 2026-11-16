import { apiGet } from './client';
import type { RowResponse, TitleSummary } from './types';

export const getRow = (rowKey: string, signal?: AbortSignal) =>
  apiGet<RowResponse>(`/titles/rows/${rowKey}`, { signal });

export const getFeatured = (signal?: AbortSignal) =>
  apiGet<TitleSummary>('/titles/featured', { signal });
