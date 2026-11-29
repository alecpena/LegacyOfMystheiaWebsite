import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { ALL_LAYERS, WorldMap, type MapLayers } from '../v2/WorldMap';
import { InlineText } from '../components/articles/InlineText';
import { archive, articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { TONE_COLOR, regionHref } from '../v2/config';
import { presentationOf, shippedRegions } from '../v2/model';
import { V2NotFoundPage } from './V2NotFoundPage';
import type { Article, MapRegion, Tone } from '../types/article';

const get = (id: string) => articleById.get(id);

interface Entry { region: MapRegion; article: Article; n: number }

function Detail({ e }: { e: Entry }) {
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

/** The V2 map: a selectable schematic with layers and a list view. The outline is a stand-in until approved art exists. */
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
  const selectedId = params.get('region');
  const selected = entries.find((e) => e.region.id === selectedId) ?? null;

  const select = (r: MapRegion | null) => setParams(r && r.id !== selectedId ? { region: r.id } : {}, { replace: true });

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && selectedId) setParams({}, { replace: true }); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, setParams]);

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
          {view === 'map' && (
            <fieldset className="v2-layers">
              <legend>Layers</legend>
              {(['regions', 'names', 'borders'] as const).map((k) => (
                <label key={k}><input type="checkbox" checked={layers[k]} onChange={() => toggle(k)} /><span>{k[0].toUpperCase() + k.slice(1)}</span></label>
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
              />
              <div className="v2-mapcap"><span>Press Esc to clear the selection</span><span>Schematic · not canonical</span></div>
            </div>
            <div className="v2-mapside">
              <div className="v2-md-panel" aria-live="polite">
                {selected
                  ? <Detail e={selected} />
                  : <div className="v2-md"><h2 className="v2-md-title">Choose a region</h2><p>Select a region on the map, or pick one from the list below. Each one opens its page.</p></div>}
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
