import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Search, X } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { ALL_LAYERS, type MapLayers } from '../v2/WorldMap';
import { ImmersiveMap } from '../v2/ImmersiveMap';
import { archive, articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { TONE_COLOR } from '../v2/config';
import { presentationOf, shippedRegions } from '../v2/model';
import { Detail, PlaceDetail, type Entry } from './V2MapPage';
import { V2NotFoundPage } from './V2NotFoundPage';
import type { MapLandmark, MapRegion, Tone } from '../types/article';

const get = (id: string) => articleById.get(id);

const LAYER_CHIPS = [['regions', 'Regions'], ['names', 'Names'], ['peaceful', 'Peaceful borders'], ['claims', 'Claim borders'], ['disputed', 'Disputed territory']] as const;

interface Hit { kind: 'region' | 'place'; id: string; label: string; hint: string }

/** A small find box over the regions and landmarks: type, pick with the mouse, or press Enter for the first match. */
function Find({ hits, onPick }: { hits: Hit[]; onPick: (h: Hit) => void }) {
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? hits.filter((h) => h.label.toLowerCase().includes(s)).slice(0, 8) : [];
  }, [q, hits]);
  const choose = (h: Hit) => { onPick(h); setQ(''); };
  return (
    <div className="ix-find">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        value={q}
        placeholder="Find a region or landmark…"
        aria-label="Find a region or landmark"
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches[0]) { e.preventDefault(); choose(matches[0]); }
          else if (e.key === 'Escape' && q) { e.stopPropagation(); setQ(''); }
        }}
      />
      {matches.length > 0 && (
        <ul className="ix-glass" aria-label="Matches">
          {matches.map((h) => (
            <li key={`${h.kind}:${h.id}`}><button type="button" onClick={() => choose(h)}>{h.label}<small>{h.hint}</small></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The immersive map (preview): the painted map as a full-width stage that tilts as you zoom in, with the detail panel,
 * layers and lists floating over it. The classic map page stays at /v2/map.
 */
export function V2MapExplorePage() {
  usePageTitle('Map of Mystheia (immersive preview)');
  const map = archive.map;
  const [params, setParams] = useSearchParams();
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
  const anySelected = !!(selected || selectedPlace);

  // A region and a place are never picked together; picking the one that is already picked clears it.
  const select = (r: MapRegion | null) => setParams(r && r.id !== selectedId ? { region: r.id } : {}, { replace: true });
  const selectPlace = (l: MapLandmark) => setParams(l.id !== placeId ? { place: l.id } : {}, { replace: true });
  const clear = () => setParams({}, { replace: true });

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && anySelected) setParams({}, { replace: true }); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anySelected, setParams]);

  const hits = useMemo<Hit[]>(() => [
    ...entries.map((e) => ({ kind: 'region' as const, id: e.region.id, label: e.article.title, hint: 'Region' })),
    ...places.map((l) => ({ kind: 'place' as const, id: l.id, label: l.label, hint: 'Landmark' })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [map]);

  if (!map || entries.length === 0) return <V2NotFoundPage what="map" />;
  const toggle = (k: keyof MapLayers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const regionOf = (id?: string): Entry | undefined => (id ? entries.find((e) => e.region.id === id) : undefined);
  const drawerTone = selectedPlace ? regionOf(selectedPlace.regionId) : selected;
  const drawerColour = drawerTone ? TONE_COLOR[presentationOf(drawerTone.article).tone as Tone] : undefined;

  return (
    <V2Shell overlay={false}>
      <h1 className="sr-only">Map of Mystheia</h1>
      <ImmersiveMap
        data={map}
        label={`${map.title}. Select a region or a landmark to read about it.`}
        layers={layers}
        numbers={numbers}
        hoverId={hover}
        activeId={selected?.region.id ?? null}
        activePlaceId={selectedPlace?.id ?? null}
        onHover={setHover}
        onSelect={select}
        onSelectPlace={selectPlace}
      >
        <div className="ix-toolbar">
          <fieldset className="ix-glass ix-chips">
            <legend>Layers</legend>
            {([...LAYER_CHIPS, ...(places.length ? [['places', 'Places'] as const] : [])] as const)
              .filter(([k]) => k === 'regions' || k === 'names' || k === 'places' || !!map.borders?.[k])
              .map(([k, label]) => (
                <label key={k}><input type="checkbox" checked={layers[k]} onChange={() => toggle(k)} /><span>{label}</span></label>
              ))}
          </fieldset>
          <Link className="ix-glass ix-classic" to="/v2/map">Classic view</Link>
          <Find hits={hits} onPick={(h) => { if (h.kind === 'region') { const r = regionOf(h.id)?.region; if (r) setParams({ region: r.id }, { replace: true }); } else setParams({ place: h.id }, { replace: true }); }} />
        </div>

        <aside className="ix-glass ix-drawer" aria-live="polite" aria-label="Details" style={drawerColour ? ({ ['--c' as string]: drawerColour } as React.CSSProperties) : undefined}>
          {anySelected && <button type="button" className="ix-drawer-x" aria-label="Clear the selection" onClick={clear}><X size={18} aria-hidden="true" /></button>}
          {selectedPlace
            ? <PlaceDetail place={selectedPlace} regionLabel={regionOf(selectedPlace.regionId)?.article.title} onRegion={() => { const r = regionOf(selectedPlace.regionId)?.region; if (r) select(r); }} />
            : selected
              ? <Detail e={selected} />
              : <div className="v2-md"><h2 className="v2-md-title">Choose a region</h2><p>Select a region or landmark on the map, or from the rail below. Zoom in and the map leans over the land; the Tilt switch turns that off.</p></div>}
        </aside>

        <div className="ix-glass ix-rail">
          <div className="ix-rail-group">
          <h2>Regions</h2>
          <ol aria-label="Regions">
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
          {places.length > 0 && (
            <div className="ix-rail-group">
              <h2>Landmarks</h2>
              <ul aria-label="Landmarks">
                {places.map((l) => (
                  <li key={l.id}>
                    <button type="button" aria-pressed={selectedPlace?.id === l.id} onClick={() => selectPlace(l)}>
                      <MapPin size={13} aria-hidden="true" />{l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ImmersiveMap>
    </V2Shell>
  );
}
