/** The site footer: the TMDB logo and notice, and the non-affiliation disclaimer. */
export default function Footer() {
  return (
    <footer className="gutter-x py-10 text-center text-ink-muted">
      {/* TMDB requires its approved logo, unmodified and smaller than the app's own wordmark. */}
      <a
        href="https://www.themoviedb.org/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block"
      >
        <img src="/tmdb-logo.svg" alt="TMDB" width="120" height="16" className="h-auto w-30" />
      </a>
      {/* TMDB requires this sentence to be prominent, so it is larger than the disclaimer. */}
      <p className="mt-3 text-sm">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
      <p className="mt-2 text-xs">
        Educational portfolio project. Not affiliated with or endorsed by Netflix.
      </p>
    </footer>
  );
}
