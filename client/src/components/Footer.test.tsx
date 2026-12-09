import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Footer from './Footer';

describe('Footer', () => {
  it('shows the notice TMDB requires, word for word', () => {
    render(<Footer />);
    expect(
      screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.'),
    ).toBeInTheDocument();
  });

  it('shows the Netflix non-affiliation disclaimer', () => {
    render(<Footer />);
    expect(
      screen.getByText(
        'Educational portfolio project. Not affiliated with or endorsed by Netflix.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the approved TMDB logo as a link to themoviedb.org', () => {
    render(<Footer />);
    const link = screen.getByRole('link', { name: 'TMDB' });
    expect(link).toHaveAttribute('href', 'https://www.themoviedb.org/');
    expect(screen.getByRole('img', { name: 'TMDB' })).toHaveAttribute('src', '/tmdb-logo.svg');
  });

  it('is exposed as the page contentinfo landmark', () => {
    render(<Footer />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/TMDB API/);
  });
});
