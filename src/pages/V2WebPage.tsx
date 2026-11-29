import { useSearchParams } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { WebExplorer } from '../v2/WebExplorer';
import { articleById, articles } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';

/** The relationship web (route: /v2/web?focus=<entry id>). */
export function V2WebPage() {
  usePageTitle('Web of Mystheia');
  const [params, setParams] = useSearchParams();
  const asked = params.get('focus') ?? '';
  const focusId = articleById.has(asked) ? asked : articleById.has('mystheia') ? 'mystheia' : articles[0]?.id;

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Web of Mystheia</li></ol></nav>
        <div className="v2-eyebrow">How everything connects</div>
        <h1 className="v2-h1">Web of Mystheia</h1>
        <p className="v2-lede">Start anywhere and follow the connections: peoples to places, orders to the powers they use. Built from each entry’s stated relationships.</p>
        {focusId ? <WebExplorer focusId={focusId} onFocus={(id) => setParams({ focus: id })} /> : <div className="v2-empty"><h2>Nothing to connect yet</h2><p>No entries have been published.</p></div>}
      </div>
    </V2Shell>
  );
}
