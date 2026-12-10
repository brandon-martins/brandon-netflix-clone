import { Check, Plus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import type { TitleSummary } from '../api/types';
import { useAuth } from '../features/auth/useAuth';
import { isSaved, useMyList, useMyListActions } from '../features/my-list/useMyList';

/** Adds or removes a title. Signed-out visitors are sent to sign in and then brought back. */
export default function MyListButton({ title }: { title: TitleSummary }) {
  const { user, isLoading } = useAuth();
  const { data } = useMyList();
  const { add, remove } = useMyListActions();
  const navigate = useNavigate();
  const location = useLocation();

  const saved = isSaved(data?.items, title.mediaType, title.id);

  function toggle() {
    if (!user) {
      // Send signed-out visitors to sign in, then bring them back here.
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    (saved ? remove : add).mutate(title);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isLoading}
      aria-pressed={saved}
      className="inline-flex items-center gap-2 rounded bg-white/20 px-5 py-2 font-semibold backdrop-blur hover:bg-white/30 disabled:opacity-60"
    >
      {saved ? <Check aria-hidden="true" size={18} /> : <Plus aria-hidden="true" size={18} />}
      My List
    </button>
  );
}
