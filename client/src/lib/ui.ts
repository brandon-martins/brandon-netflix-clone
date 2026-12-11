/** Responsive poster grid used by My List and Search. */
export const gridClasses =
  'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';

/** Router state attached to links that open the details view over the current page. */
export interface DetailsLinkState {
  backgroundLocation?: import('react-router').Location;
  autoplay?: boolean;
}
