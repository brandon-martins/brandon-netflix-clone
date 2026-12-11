import Banner from '../components/Banner';
import Row from '../components/Row';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { HOME_ROWS } from '../lib/rows';

/** The home page: the hero banner followed by every content row. */
export default function Home() {
  useDocumentTitle('Nightreel');
  return (
    <>
      <Banner />
      <div className="relative z-10 -mt-12 space-y-6 pb-12 md:-mt-20">
        {HOME_ROWS.map((row) => (
          <Row key={row.key} rowKey={row.key} label={row.label} />
        ))}
      </div>
    </>
  );
}
