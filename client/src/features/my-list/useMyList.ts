import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addToMyList, getMyList, removeFromMyList } from '../../api/myList';
import type { ListItem, MediaType, TitleSummary } from '../../api/types';
import { useToast } from '../../components/Toast';
import { useAuth } from '../auth/useAuth';

const KEY = ['my-list'] as const;
type ListData = { items: ListItem[] };

/** The signed-in user's saved titles. The request only runs once someone is signed in. */
export function useMyList() {
  const { user } = useAuth();
  return useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => getMyList(signal),
    enabled: Boolean(user),
  });
}

/** Whether a title is in the list. */
export const isSaved = (items: ListItem[] | undefined, mediaType: MediaType, id: number) =>
  Boolean(items?.some((i) => i.mediaType === mediaType && i.id === id));

/**
 * Add and remove with optimistic updates: the button flips instantly, and rolls back with an
 * error message if the server says no.
 */
export function useMyListActions() {
  const queryClient = useQueryClient();
  const toast = useToast();

  async function optimistic(update: (items: ListItem[]) => ListItem[]) {
    await queryClient.cancelQueries({ queryKey: KEY });
    const previous = queryClient.getQueryData<ListData>(KEY);
    queryClient.setQueryData<ListData>(KEY, (old) => ({ items: update(old?.items ?? []) }));
    return { previous };
  }

  function rollback(previous: ListData | undefined, message: string) {
    queryClient.setQueryData(KEY, previous);
    toast(message, 'error');
  }

  const add = useMutation({
    mutationFn: (title: Pick<TitleSummary, 'id' | 'mediaType'> & Partial<TitleSummary>) =>
      addToMyList({ tmdbId: title.id, mediaType: title.mediaType }),
    onMutate: (title) =>
      optimistic((items) => [
        {
          id: title.id,
          mediaType: title.mediaType,
          title: title.title ?? '',
          posterPath: title.posterPath ?? null,
          backdropPath: title.backdropPath ?? null,
          addedAt: new Date().toISOString(),
        },
        ...items,
      ]),
    onSuccess: (_data, title) => toast(`Added ${title.title ?? 'title'} to My List.`),
    onError: (error, _title, context) => rollback(context?.previous, error.message),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });

  const remove = useMutation({
    mutationFn: (title: Pick<TitleSummary, 'id' | 'mediaType'> & Partial<TitleSummary>) =>
      removeFromMyList({ tmdbId: title.id, mediaType: title.mediaType }),
    onMutate: (title) =>
      optimistic((items) =>
        items.filter((i) => !(i.mediaType === title.mediaType && i.id === title.id)),
      ),
    onSuccess: (_data, title) => toast(`Removed ${title.title ?? 'title'} from My List.`),
    onError: (error, _title, context) => rollback(context?.previous, error.message),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });

  return { add, remove };
}
