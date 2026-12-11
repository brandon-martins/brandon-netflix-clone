import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import TitleModal from './components/TitleModal';
import Home from './pages/Home';
import Login from './pages/Login';
import MyList from './pages/MyList';
import Register from './pages/Register';
import Search from './pages/Search';
import type { DetailsLinkState } from './lib/ui';

/** The app shell: navigation, the page routes, the footer and the details dialog on top. */
export default function App() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);

  const showingTitle = location.pathname.startsWith('/title/');
  const state = location.state as DetailsLinkState | null;
  // The details view sits on top of the page the visitor was on. If someone opens a title link
  // directly, there is no such page, so the home page goes underneath.
  const pageLocation = state?.backgroundLocation ?? (showingTitle ? '/' : location);

  // After navigating to a new page, move focus to the content so keyboard and screen-reader
  // users start at the top of it. Opening or closing the details view is left alone, because the
  // browser already handles focus for the dialog.
  useEffect(() => {
    const was = previousPath.current;
    previousPath.current = location.pathname;
    if (was === location.pathname || showingTitle || was.startsWith('/title/')) return;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0 });
  }, [location.pathname, showingTitle]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-black"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" ref={mainRef} tabIndex={-1} className="outline-none">
        <Routes location={pageLocation}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/my-list" element={<MyList />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      {showingTitle && (
        <Routes>
          <Route path="/title/:type/:id" element={<TitleModal />} />
        </Routes>
      )}
    </>
  );
}
