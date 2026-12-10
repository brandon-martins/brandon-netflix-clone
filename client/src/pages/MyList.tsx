import { Link } from 'react-router';
import ErrorState from '../components/ErrorState';
import { CardSkeleton } from '../components/Skeletons';
import TitleCard from '../components/TitleCard';
import { useAuth } from '../features/auth/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { gridClasses } from '../lib/ui';
import { useMyList, useMyListActions } from '../features/my-list/useMyList';

const grid = gridClasses;

/** The signed-in user's saved titles, with a Remove button on each. */
export default function MyList() {
  useDocumentTitle('My List · Nightreel');
  const { user, isLoading: authLoading } = useAuth();
  const list = useMyList();
  const { remove } = useMyListActions();

  return (
    <section className="gutter-x pb-12 pt-28">
      <h1 className="text-3xl font-bold">My List</h1>

      {authLoading && (
        <div role="status" aria-label="Loading My List" aria-busy="true" className={`${grid} mt-6`}>
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {!authLoading && !user && (
        <div className="mt-6 max-w-md">
          <p className="text-ink-muted">Sign in to save titles and see them here.</p>
          <Link
            to="/login"
            state={{ from: '/my-list' }}
            className="mt-4 inline-block rounded bg-accent px-4 py-2 font-semibold hover:bg-accent-hover"
          >
            Sign in
          </Link>
        </div>
      )}

      {user && list.isPending && (
        <div role="status" aria-label="Loading My List" aria-busy="true" className={`${grid} mt-6`}>
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {user && list.isError && (
        <div className="mt-6">
          <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
        </div>
      )}

      {user && list.data && list.data.items.length === 0 && (
        <p className="mt-6 text-ink-muted">
          Your list is empty. Browse titles and press <strong>My List</strong> to save them here.
        </p>
      )}

      {user && list.data && list.data.items.length > 0 && (
        <ul className={`${grid} mt-6`}>
          {list.data.items.map((item) => (
            <li key={`${item.mediaType}-${item.id}`} className="space-y-2">
              <TitleCard title={item} fluid />
              <button
                type="button"
                onClick={() => remove.mutate(item)}
                aria-label={`Remove ${item.title} from My List`}
                className="w-full rounded bg-white/10 py-1 text-xs font-semibold hover:bg-white/20"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
