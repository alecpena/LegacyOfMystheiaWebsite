import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { RegionStrip } from '../v2/blocks';
import { EntryCard } from '../v2/cards';
import { Reveal } from '../v2/Reveal';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { archive, articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { TONE_COLOR, regionHref } from '../v2/config';
import { facetOf, infoValue, presentationOf, shippedRegions } from '../v2/model';
import type { Tone } from '../types/article';

const get = (id: string) => articleById.get(id);

function labelLines(label: string): string[] {
  const words = label.replace(/^The /, '').split(' ');
  if (words.length < 2) return words;
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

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
                <svg viewBox={map.viewBox.join(' ')} role="group" aria-label="Schematic map of Mystheia. Each region links to its page.">
                  <path d={map.land} className="v2-map-land" />
                  {map.regions.map((r) => {
                    const a = regionOfMap(r.articleId);
                    if (!a) return null;
                    const on = hover === a.id;
                    const { cx, cy, rx, ry } = r.shape;
                    const lines = labelLines(r.label);
                    return (
                      <g
                        key={r.id}
                        className={`v2-map-region${on ? ' on' : ''}`}
                        role="link"
                        tabIndex={0}
                        aria-label={a.title}
                        style={{ ['--c' as string]: TONE_COLOR[r.tone as Tone] ?? '#888' }}
                        onMouseEnter={() => setHover(a.id)}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover(a.id)}
                        onBlur={() => setHover(null)}
                        onClick={() => navigate(regionHref(a.slug))}
                        onKeyDown={(e) => { if (e.key === 'Enter') navigate(regionHref(a.slug)); }}
                      >
                        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} strokeDasharray={r.dashed ? '1.6 1.1' : undefined} />
                        <text x={cx} y={cy - (lines.length - 1) * 1.7 + 1}>{lines.map((l, i) => <tspan key={l} x={cx} dy={i === 0 ? 0 : 3.4}>{l}</tspan>)}</text>
                      </g>
                    );
                  })}
                </svg>
                <div className="v2-mapcap"><span>Hover or focus a region to light it up</span><span>Schematic · not canonical</span></div>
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
            <Reveal><div className="v2-eyebrow">Compare</div><h2 id="compare-h">The four regions side by side</h2><p className="v2-lede">Broad overviews, not a census.</p></Reveal>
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

