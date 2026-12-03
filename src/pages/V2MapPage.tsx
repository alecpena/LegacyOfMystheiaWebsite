import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { ALL_LAYERS, WorldMap, type MapLayers } from '../v2/WorldMap';
import { InlineText } from '../components/articles/InlineText';
import { archive, articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { TONE_COLOR, regionHref, v2PathFor } from '../v2/config';
import { presentationOf, shippedRegions } from '../v2/model';
import { V2NotFoundPage } from './V2NotFoundPage';
import type { Article, MapLandmark, MapRegion, Tone } from '../types/article';

const get = (id: string) => articleById.get(id);

export interface Entry { region: MapRegion; article: Article; n: number }

export function Detail({ e }: { e: Entry }) {
  const { article } = e;
  const { tone } = presentationOf(article);
  const tagline = article.presentation?.tagline;
  return (
    <div className="v2-md" style={{ ['--c' as string]: TONE_COLOR[tone as Tone] }}>
      <div className="v2-kicker">{article.type}</div>
      <h2 className="v2-md-title">{article.title}</h2>
      {tagline && <p className="v2-md-tag">{tagline}</p>}
      <p><InlineText text={article.summary} /></p>
      {article.infobox.length > 0 && (
        <dl className="v2-md-facts">
          {article.infobox.slice(0, 4).map((r) => <div key={r.label}><dt>{r.label}</dt><dd><InlineText text={r.value} /></dd></div>)}
        </dl>
      )}
      <Link className="v2-btn" to={regionHref(article.slug)}>Read about {article.title.replace(/^The /, 'the ')} <ArrowRight size={14} aria-hidden="true" /></Link>
    </div>
  );
}

export function PlaceDetail({ place, regionLabel, onRegion }: { place: MapLandmark; regionLabel?: string; onRegion?: () => void }) {
  const article = articleById.get(place.articleId);
  return (
    <div className="v2-md">
      <div className="v2-kicker">Landmark</div>
      <h2 className="v2-md-title">{place.label}</h2>
      {regionLabel && onRegion && <button type="button" className="v2-md-region" onClick={onRegion}>{regionLabel}</button>}
      <p>{place.blurb}</p>
      {article && <Link className="v2-btn" to={v2PathFor(article)}>Read: {article.title} <ArrowRight size={14} aria-hidden="true" /></Link>}
    </div>
  );
}

const LAYER_CHIPS = [['regions', 'Regions'], ['names', 'Names'], ['peaceful', 'Peaceful borders'], ['claims', 'Claim borders'], ['disputed', 'Disputed territory']] as const;

/** The V2 map: the painted map with selectable regions, layers and a list view. */
export function V2MapPage() {
  usePageTitle('Map of Mystheia');
  const map = archive.map;
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<'map' | 'list'>('map');
  const [hover, setHover] = useState<string | null>(null);
  const [layers, setLayers] = useState<MapLayers>(ALL_LAYERS);

  const entries: Entry[] = map
    ? shippedRegions(get).flatMap(({ article }, i) => {
        const region = map.regions.find((r) => r.articleId === article.id);
        return region ? [{ region, article, n: i + 1 }] : [];
      })
    : [];
  const numbers = Object.fromEntries(entries.map((e) => [e.region.id, e.n]));
  const places = map?.landmarks ?? [];
  const selectedId = params.get('region');
  const selected = entries.find((e) => e.region.id === selectedId) ?? null;
  const placeId = params.get('place');
  const selectedPlace = places.find((l) => l.id === placeId) ?? null;
  const anySelected = !!(selectedId || placeId);

  // A region and a place are never picked together; picking the one that is already picked clears it.
  const select = (r: MapRegion | null) => setParams(r && r.id !== selectedId ? { region: r.id } : {}, { replace: true });
  const selectPlace = (l: MapLandmark) => setParams(l.id !== placeId ? { place: l.id } : {}, { replace: true });

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && anySelected) setParams({}, { replace: true }); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anySelected, setParams]);

  if (!map || entries.length === 0) return <V2NotFoundPage what="map" />;
  const toggle = (k: keyof MapLayers) => setLayers((l) => ({ ...l, [k]: !l[k] }));

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Map</li></ol></nav>
        <div className="v2-eyebrow">The island of Mystheia</div>
        <h1 className="v2-h1">Map of Mystheia</h1>
        <p className="v2-lede">Select a region to read about it. The Forbidden Lands lie in the north, closest to the Ominous North; four regions meet around the Central Lands.</p>

        <div className="v2-mapbar">
          <div className="v2-seg" role="group" aria-label="Map view">
            <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button>
            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
          </div>
          <Link className="v2-btn" to="/v2/map/explore">Try the immersive map (preview)</Link>
          {view === 'map' && (
            <fieldset className="v2-layers">
              <legend>Layers</legend>
              {([...LAYER_CHIPS, ...(places.length ? [['places', 'Places'] as const] : [])] as const).filter(([k]) => k === 'regions' || k === 'names' || k === 'places' || !!map.borders?.[k]).map(([k, label]) => (
                <label key={k}><input type="checkbox" checked={layers[k]} onChange={() => toggle(k)} /><span>{label}</span></label>
              ))}
            </fieldset>
          )}
        </div>

        {view === 'map' ? (
          <div className="v2-mappage">
            <div className="v2-mapcard v2-mapcard-big">
              <WorldMap
                data={map}
                mode="select"
                label={`${map.title}. Select a region to read about it.`}
                activeId={selected?.region.id ?? null}
                hoverId={hover}
                layers={layers}
                numbers={numbers}
                onHover={setHover}
                onSelect={select}
                zoomable
                activePlaceId={selectedPlace?.id ?? null}
                onSelectPlace={selectPlace}
              />
              <div className="v2-mapcap"><span>Drag to pan · scroll or pinch to zoom · arrow keys and + / − when focused · Esc to clear</span><span>Concept art · not canonical</span></div>
            </div>
            <div className="v2-mapside">
              <div className="v2-md-panel" aria-live="polite">
                {selectedPlace
                  ? <PlaceDetail
                      place={selectedPlace}
                      regionLabel={entries.find((e) => e.region.id === selectedPlace.regionId)?.article.title}
                      onRegion={() => { const r = entries.find((e) => e.region.id === selectedPlace.regionId)?.region; if (r) select(r); }}
                    />
                  : selected
                    ? <Detail e={selected} />
                    : <div className="v2-md"><h2 className="v2-md-title">Choose a region</h2><p>Select a region on the map, or pick one from the list below. Zoom in to find landmarks. Each one opens its page.</p></div>}
              </div>
              <ol className="v2-maplegend" aria-label="Regions">
                {entries.map((e) => (
                  <li key={e.region.id}>
                    <button
                      type="button"
                      aria-pressed={selected?.region.id === e.region.id}
                      style={{ ['--c' as string]: TONE_COLOR[presentationOf(e.article).tone as Tone] }}
                      onClick={() => select(e.region)}
                      onMouseEnter={() => setHover(e.region.id)}
                      onMouseLeave={() => setHover(null)}
                    >
                      <span className="v2-maplegend-n" aria-hidden="true">{e.n}</span>{e.article.title}
                    </button>
                  </li>
                ))}
              </ol>
              {places.length > 0 && (
                <>
                  <p className="v2-placelegend-h" aria-hidden="true">Landmarks</p>
                  <ul className="v2-maplegend v2-placelegend" aria-label="Landmarks">
                    {places.map((l) => (
                      <li key={l.id}>
                        <button type="button" aria-pressed={selectedPlace?.id === l.id} onClick={() => selectPlace(l)}>
                          <span className="v2-maplegend-n" aria-hidden="true"><MapPin size={13} /></span>{l.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        ) : (
          <ol className="v2-maplist">
            {entries.map((e) => {
              const { tone } = presentationOf(e.article);
              return (
                <li key={e.region.id} style={{ ['--c' as string]: TONE_COLOR[tone as Tone] }}>
                  <Link to={regionHref(e.article.slug)}>
                    <span className="v2-kicker">{e.article.type}</span>
                    <strong>{e.article.title}</strong>
                    {e.article.presentation?.tagline && <em>{e.article.presentation.tagline}</em>}
                    <span className="v2-maplist-sum"><InlineText text={e.article.summary} /></span>
                    <span className="v2-link">Read the entry <ArrowRight size={13} aria-hidden="true" /></span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        <p className="v2-mapnote">{map.notice}</p>
      </div>
    </V2Shell>
  );
}
