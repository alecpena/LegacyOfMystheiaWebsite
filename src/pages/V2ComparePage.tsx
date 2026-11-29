import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { ShareButton } from '../v2/ShareButton';
import { InlineText } from '../components/articles/InlineText';
import { CanonBadge } from '../components/common/CanonBadge';
import { articleById } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';
import { regionHref } from '../v2/config';
import { compareRegions, comparePath, countDifferences, pickPair, type CompareCell } from '../v2/compare';
import { presentationOf, shippedRegions } from '../v2/model';

const get = (id: string) => articleById.get(id);

function Cell({ cell }: { cell: CompareCell }) {
  if (cell.text === '') return <span className="v2-dash" aria-label="Nothing stated">—</span>;
  return (
    <>
      {cell.items ? <ul className="v2-cmp-items">{cell.items.map((i) => <li key={i}>{i}</li>)}</ul> : <InlineText text={cell.markup} />}
      {cell.canon && cell.canon !== 'established' && <> <CanonBadge status={cell.canon} /></>}
    </>
  );
}

/** Two regions side by side, drawn from what each entry says. Shareable: the chosen pair is in the address. */
export function V2ComparePage() {
  usePageTitle('Compare regions');
  const [params, setParams] = useSearchParams();
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const idA = useId(), idB = useId();
  const shipped = shippedRegions(get);
  const ids = shipped.map((r) => r.article.id);
  const pair = pickPair(params.get('a'), params.get('b'), ids);
  const choose = (a: string, b: string) => setParams({ a, b }, { replace: true });

  if (!pair) {
    return (
      <V2Shell overlay={false}>
        <div className="v2-wrap v2-top">
          <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li><Link to="/v2/regions">Regions</Link></li><li>Compare</li></ol></nav>
          <h1 className="v2-h1">Compare regions</h1>
          <div className="v2-empty"><h2>Nothing to compare yet</h2><p>At least two region entries must be published.</p></div>
        </div>
      </V2Shell>
    );
  }

  const [a, b] = pair.map((id) => get(id)!);
  const rows = compareRegions(a, b, get);
  const diffs = countDifferences(rows);
  const shown = onlyDiffs ? rows.filter((r) => !r.same) : rows;
  const side = (art: typeof a) => ({ art, tone: presentationOf(art).tone });
  const sides = [side(a), side(b)];

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top v2-cmp">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li><Link to="/v2/regions">Regions</Link></li><li>Compare</li></ol></nav>
        <div className="v2-eyebrow">Side by side</div>
        <h1 className="v2-h1">Compare regions</h1>
        <p className="v2-lede">Pick any two. Rows come straight from each entry, so a dash means that entry says nothing about it. These are broad tendencies, not a census.</p>

        <div className="v2-cmp-controls">
          <div className="v2-cmp-pick">
            <label htmlFor={idA}>First region</label>
            <select id={idA} value={a.id} onChange={(e) => choose(e.target.value, e.target.value === b.id ? a.id : b.id)}>
              {shipped.map((r) => <option key={r.article.id} value={r.article.id}>{r.article.title}</option>)}
            </select>
          </div>
          <button type="button" className="v2-btn ghost v2-cmp-swap" onClick={() => choose(b.id, a.id)}>
            <ArrowLeftRight size={15} aria-hidden="true" /> Swap<span className="sr-only"> the two regions</span>
          </button>
          <div className="v2-cmp-pick">
            <label htmlFor={idB}>Second region</label>
            <select id={idB} value={b.id} onChange={(e) => choose(e.target.value === a.id ? b.id : a.id, e.target.value)}>
              {shipped.map((r) => <option key={r.article.id} value={r.article.id}>{r.article.title}</option>)}
            </select>
          </div>
        </div>

        <div className="v2-cmp-heads">
          {sides.map(({ art, tone }) => (
            <div key={art.id} className="v2-cmp-head" data-tone={tone}>
              <span className="v2-kicker">{art.type}</span>
              <h2>{art.title}</h2>
              <p><InlineText text={art.presentation?.tagline ?? art.summary} /></p>
              <Link className="v2-link" to={regionHref(art.slug)}>Open {art.title.replace(/^The /, 'the ')}</Link>
            </div>
          ))}
        </div>

        <div className="v2-cmp-bar">
          <p className="v2-cmp-summary" role="status" aria-live="polite">
            {rows.length === 0 ? 'Neither entry has anything to compare.' : diffs === 0 ? `All ${rows.length} aspects match.` : `${diffs} of ${rows.length} aspects differ.`}
          </p>
          <label className="v2-web-toggle"><input type="checkbox" checked={onlyDiffs} onChange={(e) => setOnlyDiffs(e.target.checked)} /> Only show differences</label>
          <ShareButton title={`${a.title} compared with ${b.title}`} />
        </div>

        {shown.length > 0 && (
          <div className="v2-tablewrap" role="region" aria-label="Comparison, scrollable" tabIndex={0}>
            <table className="v2-table v2-cmp-table">
              <caption className="sr-only">{a.title} compared with {b.title}</caption>
              <thead><tr><th scope="col">Aspect</th><th scope="col">{a.title}</th><th scope="col">{b.title}</th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className={r.same ? 'same' : 'differs'}>
                    <th scope="row">{r.label}<span className={`v2-cmp-flag ${r.same ? 'same' : 'differs'}`}>{r.same ? 'Same' : 'Differs'}</span></th>
                    <td data-region={a.title}><Cell cell={r.a} /></td>
                    <td data-region={b.title}><Cell cell={r.b} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="v2-more"><Link className="v2-link" to={comparePath()}>Reset</Link></p>
      </div>
    </V2Shell>
  );
}
