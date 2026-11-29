import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { RegionStrip } from '../v2/blocks';
import { WorldMap } from '../v2/WorldMap';
import { EntryCard } from '../v2/cards';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { archive, articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { regionHref } from '../v2/config';
import { comparePath } from '../v2/compare';
import { facetOf, infoValue, presentationOf, shippedRegions } from '../v2/model';

const get = (id: string) => articleById.get(id);

/** Regions of Mystheia: an interactive schematic, a numbered list, a comparison table, and the territories beyond. */
export function V2RegionsPage() {
  usePageTitle('Regions of Mystheia');
  const navigate = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  const shipped = shippedRegions(get);
  const principal = shipped.filter((r) => r.def.group === 'principal');
  const central = shipped.filter((r) => r.def.group === 'beyond');
  const map = archive.map;
  const worldEntries = ['mystheia', 'sovereign-states', 'diamach-republic'].map(get).filter((a): a is NonNullable<typeof a> => !!a);
  const regionOfMap = (articleId?: string) => (articleId ? get(articleId) : undefined);
  const listed = shipped.filter((r) => r.def.id !== 'forbidden-lands');
  const numbers = map ? Object.fromEntries(listed.flatMap((r, i) => { const m = map.regions.find((x) => x.articleId === r.article.id); return m ? [[m.id, i + 1]] : []; })) : {};
  const mapHover = map?.regions.find((r) => r.articleId === hover)?.id ?? null;

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Regions</li></ol></nav>
        <div className="v2-eyebrow">The island of Mystheia</div>
        <h1 className="v2-h1">Regions of Mystheia</h1>
        <p className="v2-lede">Four principal regions meet around the Central Lands. Their identities describe broad tendencies, never uniform populations.</p>

        {shipped.length === 0 ? (
          <div className="v2-empty"><h2>The regions are being prepared</h2><p>No region entries have been published yet.</p></div>
        ) : (
          <div className={`v2-explore${map ? '' : ' no-map'}`}>
            {map && (
              <div className="v2-mapcard">
                <WorldMap
                  data={map}
                  mode="link"
                  label="Map of Mystheia. Each region links to its page."
                  hoverId={mapHover}
                  numbers={numbers}
                  onHover={(id) => setHover(id ? (map.regions.find((r) => r.id === id)?.articleId ?? null) : null)}
                  onSelect={(r) => { const a = regionOfMap(r.articleId); if (a) navigate(regionHref(a.slug)); }}
                />
                <div className="v2-mapcap"><span>Hover or focus a region to light it up · <Link className="v2-link" to="/v2/map">Open the full map</Link></span><span>Concept art · not canonical</span></div>
              </div>
            )}
            <ol className="v2-rlist">
              {shipped.filter((r) => r.def.id !== 'forbidden-lands').map(({ article }, i) => {
                const { tone } = presentationOf(article);
                const identity = infoValue(article, 'Regional identity');
                const peoples = [infoValue(article, 'Predominant people'), infoValue(article, 'Notable minority')].filter(Boolean).join(' & ');
                return (
                  <li key={article.id}>
                    <Link
                      className={`v2-rrow${hover === article.id ? ' on' : ''}`}
                      to={regionHref(article.slug)}
                      data-tone={tone}
                      onMouseEnter={() => setHover(article.id)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(article.id)}
                      onBlur={() => setHover(null)}
                    >
                      <span className="v2-rnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                      <span><strong>{article.title}</strong><small>{[identity, peoples].filter(Boolean).join(' · ') || article.type}</small></span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {principal.length >= 2 && (
        <section className="v2-section" aria-labelledby="compare-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Compare</div><h2 id="compare-h">The four regions side by side</h2><p className="v2-lede">Broad overviews, not a census. <Link className="v2-inline" to={comparePath(principal[0].article.id, principal[1].article.id)}>Compare any two regions in detail →</Link></p></Reveal>
            <Reveal>
              <div className="v2-tablewrap" role="region" aria-label="Region comparison, scrollable" tabIndex={0}>
                <table className="v2-table">
                  <thead>
                    <tr><th scope="col">Region</th><th scope="col">Regional identity</th><th scope="col">Predominant people</th><th scope="col">Notable minority</th><th scope="col">Ambrosial concentration</th><th scope="col">Latticecraft tradition <CanonBadge status="provisional" /></th></tr>
                  </thead>
                  <tbody>
                    {principal.map(({ article }) => {
                      const { tone } = presentationOf(article);
                      const craft = facetOf(article, 'latticecraft-tradition');
                      const cell = (label: string) => { const row = article.infobox.find((r) => r.label === label); return row ? <InlineText text={row.value} /> : <span className="v2-dash">—</span>; };
                      return (
                        <tr key={article.id} data-tone={tone}>
                          <th scope="row"><i aria-hidden="true" /><Link to={regionHref(article.slug)}>{article.title}</Link></th>
                          <td>{cell('Regional identity')}</td><td>{cell('Predominant people')}</td><td>{cell('Notable minority')}</td><td>{cell('Ambrosial concentration')}</td>
                          <td>{craft?.value ?? <span className="v2-dash">—</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {central.length > 0 && (
        <section className="v2-section" aria-labelledby="beyond-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">Beyond the four</div><h2 id="beyond-h">Crossroads and the unknown</h2></Reveal>
            <Reveal>
              <ul className="v2-beyond">
                {central.map(({ article }) => {
                  const { tone } = presentationOf(article);
                  return (
                    <li key={article.id}>
                      <Link className="v2-bc" to={regionHref(article.slug)} data-tone={tone}>
                        <span className="v2-bc-art" aria-hidden="true" />
                        <span className="v2-bc-body"><span className="v2-kicker">{article.type}</span><strong>{article.title}</strong><span className="v2-bc-sum"><InlineText text={article.summary} /></span></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {worldEntries.length > 0 && (
        <section className="v2-section" aria-labelledby="world-h">
          <div className="v2-wrap">
            <Reveal><div className="v2-eyebrow">The wider picture</div><h2 id="world-h">More about the world</h2></Reveal>
            <Reveal><ul className="v2-egrid">{worldEntries.map((a) => <li key={a.id}><EntryCard article={a} /></li>)}</ul></Reveal>
          </div>
        </section>
      )}

      {shipped.length > 1 && (
        <section className="v2-section" aria-label="All regions"><div className="v2-wrap"><Reveal><RegionStrip /></Reveal></div></section>
      )}
    </V2Shell>
  );
}

