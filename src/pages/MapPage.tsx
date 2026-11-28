import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { SchematicMap } from '../components/map/SchematicMap';
import { archive } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { NotFoundPage } from './NotFoundPage';

export function MapPage() {
  usePageTitle('World Map');
  if (!archive.map) return <NotFoundPage />;
  return (
    <>
      <Breadcrumbs trail={[{ label: 'The World', to: '/category/world' }, { label: 'World Map' }]} />
      <div className="content">
        <div className="eyebrow">GEOGRAPHY &amp; LOCATIONS</div>
        <h1 className="h1">Explore the World</h1>
        <p className="summary">Explore the known regions of Mystheia. Every region opens its encyclopedia entry.</p>
        <SchematicMap data={archive.map} />
      </div>
    </>
  );
}
