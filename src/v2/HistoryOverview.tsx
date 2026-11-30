import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CanonBadge } from '../components/common/CanonBadge';
import { articleById } from '../data/archive';
import { useUI } from '../data/audience';
import { Reveal } from './Reveal';
import { TimelineWalk } from './Timeline';
import { InlineText } from '../components/articles/InlineText';
import { HISTORY_OVERVIEW_ID, agesOf, keyIdeasOf, outlineOf } from './history';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** Content for the History hub, taken from the overview article: the proposed ages, then the walkable outline. */
export function HistoryOverview() {
  const { hrefFor } = useUI();
  const article = articleById.get(HISTORY_OVERVIEW_ID);
  const outline = outlineOf(article);
  const ages = agesOf(article);
  const ideas = keyIdeasOf(article);
  if (!article || (outline.length === 0 && !ages && ideas.length === 0)) return null;
  const href = hrefFor(article);
  const kalaia = articleById.get('kalaia');
  const kalaiaHref = kalaia ? hrefFor(kalaia) : null;

  return (
    <>
      {ages && (
        <section className="v2-section v2-group" aria-labelledby="hist-ages-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">A way to organize the past</div>
              <h2 id="hist-ages-h">{ages.heading}</h2>
              <p className="v2-lede v2-lede-tight">{ages.intro}. Ages overlap and did not begin everywhere at once.</p>
              <ol className="v2-ages">
                {ages.names.map((n, i) => (
                  <li key={n}><span className="v2-age-num" aria-hidden="true">{ROMAN[i] ?? i + 1}</span><span className="v2-age-name">{n}</span></li>
                ))}
              </ol>
              <p className="v2-ages-note"><CanonBadge status={article.canonStatus} /> Names are placeholders pending canon review; no dates are implied.</p>
            </Reveal>
          </div>
        </section>
      )}

      {outline.length > 0 && (
        <section className="v2-section v2-group" aria-labelledby="hist-outline-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">A working outline</div>
              <h2 id="hist-outline-h">From first observation to regional traditions</h2>
              <p className="v2-lede v2-lede-tight">A working foundation, not a locked calendar. Stages overlap and did not happen everywhere at once.</p>
              <TimelineWalk items={outline} />
              {href && <Link className="v2-link" to={href}>Read the full overview <ArrowRight size={13} aria-hidden="true" /></Link>}
            </Reveal>
          </div>
        </section>
      )}

      {ideas.length > 0 && (
        <section className="v2-section v2-group" aria-labelledby="hist-ideas-h">
          <div className="v2-wrap">
            <Reveal>
              <div className="v2-eyebrow">Worth knowing</div>
              <h2 id="hist-ideas-h">Key ideas</h2>
              <ul className="v2-egrid v2-kgrid">
                {ideas.map((k) => {
                  const to = href ? `${href}#sec-${k.id}` : null;
                  return (
                    <li key={k.id}>
                      <div className="v2-ecard v2-kcard">
                        <strong>{k.heading}</strong>
                        {k.steps.length > 0 ? (
                          <ol className="v2-ksteps">{k.steps.map((st) => <li key={st}>{st}</li>)}</ol>
                        ) : (
                          <span className="v2-ecard-sum"><InlineText text={k.text} /></span>
                        )}
                        <span className="v2-ecard-foot">
                          <CanonBadge status={k.canonStatus} />
                          {to && <Link className="v2-link" to={to}>Read more <ArrowRight size={13} aria-hidden="true" /></Link>}
                          {k.id === 'kalaia-history' && kalaiaHref && <Link className="v2-link" to={kalaiaHref}>The Kalaia <ArrowRight size={13} aria-hidden="true" /></Link>}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
