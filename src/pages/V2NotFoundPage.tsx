import { Link } from 'react-router-dom';
import { V2Shell } from '../v2/V2Shell';
import { v1Enabled } from '../data/archive';
import { usePageTitle } from '../app/usePageTitle';

export function V2NotFoundPage({ what = 'page' }: { what?: string }) {
  usePageTitle('Not found');
  return (
    <V2Shell overlay={false}>
      <section className="v2-section"><div className="v2-wrap">
        <div className="v2-empty">
          <h1 className="v2-h1">This {what} isn’t in the archive</h1>
          <p>It may have moved, or it may not be published yet.</p>
          <p><Link className="v2-link" to="/v2/regions">Browse the regions</Link> · <Link className="v2-link" to="/v2">Home</Link>{v1Enabled && <> · <Link className="v2-link" to="/">Classic archive</Link></>}</p>
        </div>
      </div></section>
    </V2Shell>
  );
}
