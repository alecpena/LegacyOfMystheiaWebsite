import { useState } from 'react';
import { Link } from 'react-router-dom';
import { articleById } from '../../data/archive';
import { InlineText } from '../articles/InlineText';
import { articlePath } from '../../app/paths';
import { WorldMap } from '../../v2/WorldMap';
import type { MapRegion, SchematicMap as SchematicMapData } from '../../types/article';

const TONES: Record<string, string> = {
  south: 'var(--tone-south)', west: 'var(--tone-west)', east: 'var(--tone-east)',
  north: 'var(--tone-north)', central: 'var(--tone-central)', mist: 'var(--tone-mist)',
};

function RegionDetail({ region }: { region: MapRegion }) {
  const article = region.articleId ? articleById.get(region.articleId) : undefined;
  return (
    <div className="map-detail">
      <h2>{region.label}</h2>
      <p>{region.blurb}</p>
      {article && article.infobox.length > 0 && (
        <dl className="panel" style={{ margin: '0 0 14px' }}>
          {article.infobox.slice(0, 6).map((row) => (
            <div className="info-row" key={row.label}><dt>{row.label}</dt><dd><InlineText text={row.value} /></dd></div>
          ))}
        </dl>
      )}
      {article
        ? <Link className="btn btn-gold" to={articlePath(article.slug)} style={{ color: '#1c241c' }}>Read the article</Link>
        : <p style={{ color: 'var(--muted)' }}>An article for this region is not published yet.</p>}
    </div>
  );
}

export function SchematicMap({ data }: { data: SchematicMapData }) {
  const [view, setView] = useState<'map' | 'list'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = data.regions.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <div className="map-tabs" role="group" aria-label="Map view">
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>Region view</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>List view</button>
      </div>

      {view === 'map' ? (
        <div className="map-layout">
          <div className="map-frame">
            <WorldMap
              data={data}
              mode="select"
              label={`${data.title}. Select a region.`}
              activeId={selectedId}
              onSelect={(r) => setSelectedId(r.id)}
            />
            <p style={{ fontSize: 12, color: '#6c6858', margin: '8px 2px 0' }}>Illustrative arrangement only. Shapes and distances carry no meaning.</p>
          </div>
          <div aria-live="polite">
            {selected
              ? <RegionDetail region={selected} />
              : <div className="map-detail"><h2>Select a region</h2><p>Choose a region on the map to read a short description and open its article. Prefer a list? Switch to <strong>List view</strong>.</p></div>}
          </div>
        </div>
      ) : (
        <div className="region-cards">
          {data.regions.map((r) => {
            const article = r.articleId ? articleById.get(r.articleId) : undefined;
            const inner = (<><strong>{r.label}</strong><small>{r.blurb}</small></>);
            return article
              ? <Link key={r.id} className="region-card" to={articlePath(article.slug)} style={{ ['--c' as string]: TONES[r.tone] }}>{inner}</Link>
              : <div key={r.id} className="region-card" style={{ ['--c' as string]: TONES[r.tone] }}>{inner}</div>;
          })}
        </div>
      )}
      <div className="callout" style={{ marginTop: 22 }}><p>{data.notice}</p></div>
    </>
  );
}
