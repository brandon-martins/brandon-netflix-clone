import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { useAuth, useLogout } from '../features/auth/useAuth';
import Wordmark from './Wordmark';

const links = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Search' },
  { to: '/my-list', label: 'My List' },
];

/** The top navigation bar, with the account area: Sign in, or the name and Sign out. */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { user, isLoading } = useAuth();
  const logout = useLogout();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${
        scrolled ? 'bg-surface' : 'bg-gradient-to-b from-black/80 to-transparent'
      }`}
    >
      <nav
        aria-label="Main"
        className="gutter-x flex flex-wrap items-center gap-x-3 gap-y-1 py-3 sm:gap-x-6"
      >
        {/* On phones the wrapper fills the first row, while the link keeps its own width. */}
        <div className="basis-full sm:basis-auto">
          <Link to="/" aria-label="Nightreel home">
            <Wordmark />
          </Link>
        </div>
        <ul className="flex flex-1 items-center gap-4 text-sm">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  isActive ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        {isLoading ? (
          <span aria-hidden="true" className="w-20" />
        ) : user ? (
          <div className="flex shrink-0 items-center gap-3 whitespace-nowrap text-sm">
            <span
              className="hidden text-ink-muted sm:inline"
              title={
                user.isGuest ? 'Guest accounts are temporary and expire after 7 days.' : undefined
              }
            >
              {user.isGuest ? 'Guest' : user.displayName}
            </span>
            <button
              type="button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className="rounded bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20 disabled:opacity-60"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="shrink-0 whitespace-nowrap rounded bg-accent px-3 py-1.5 text-sm font-semibold hover:bg-accent-hover"
          >
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
