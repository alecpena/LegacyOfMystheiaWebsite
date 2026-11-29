import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { V2Shell } from '../v2/V2Shell';
import { EntryCard } from '../v2/cards';
import { ProgressMeter, SurpriseButton, entriesFor } from '../v2/Journey';
import { reader, useReader } from '../v2/reader';
import { articles, categories } from '../data/archive';
import { progressByGroup, progressOf } from '../data/readerState';
import { usePageTitle } from '../app/usePageTitle';

/** Everything the reader has saved and read, kept in this browser only. */
export function V2JourneyPage() {
  usePageTitle('Your journey');
  const state = useReader();
  const ids = articles.map((a) => a.id);
  const progress = progressOf(state, ids);
  const byGroup = progressByGroup(state, articles.map((a) => ({ id: a.id, group: a.category })));
  const saved = entriesFor(state.bookmarks);
  const recent = entriesFor(state.recent);
  const empty = saved.length === 0 && progress.explored === 0;

  return (
    <V2Shell overlay={false}>
      <div className="v2-wrap v2-top">
        <nav className="v2-crumb" aria-label="Breadcrumb"><ol><li>Your journey</li></ol></nav>
        <div className="v2-eyebrow">Your place in the archive</div>
        <h1 className="v2-h1">Your journey</h1>
        <p className="v2-lede">Saved entries and reading progress. They are kept in this browser only: nothing is sent anywhere, and there is no account.</p>

        {empty && (
          <div className="v2-empty"><h2>Nothing here yet</h2><p>Open any entry and press <b>Save</b> to keep it, or <Link className="v2-link" to="/v2/regions">start with the regions</Link>.</p><p><SurpriseButton /></p></div>
        )}

        {progress.total > 0 && !empty && (
          <section className="v2-jsection" aria-labelledby="j-progress">
            <h2 id="j-progress">Progress</h2>
            <ProgressMeter progress={progress} label="Entries explored" />
            <ul className="v2-jgroups">
              {categories.filter((c) => byGroup[c.id]).map((c) => <li key={c.id}><ProgressMeter small progress={byGroup[c.id]} label={c.title} /></li>)}
            </ul>
            <p><SurpriseButton /></p>
          </section>
        )}

        {saved.length > 0 && (
          <section className="v2-jsection" aria-labelledby="j-saved">
            <h2 id="j-saved">Saved entries <span className="v2-count">{saved.length}</span></h2>
            <ul className="v2-egrid">
              {saved.map((a) => (
                <li key={a.id} className="v2-jsaved">
                  <EntryCard article={a} />
                  <button type="button" className="v2-jremove" onClick={() => reader.toggleBookmark(a.id)} aria-label={`Remove ${a.title} from saved entries`}>Remove</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {recent.length > 0 && (
          <section className="v2-jsection" aria-labelledby="j-recent">
            <h2 id="j-recent">Recently read</h2>
            <ul className="v2-egrid">{recent.map((a) => <li key={a.id}><EntryCard article={a} /></li>)}</ul>
          </section>
        )}

        {!empty && (
          <p className="v2-jclear">
            <button type="button" className="v2-btn ghost" onClick={() => { if (window.confirm('Clear your saved entries and reading progress from this browser?')) reader.clear(); }}>
              <Trash2 size={14} aria-hidden="true" /> Clear my journey
            </button>
          </p>
        )}
      </div>
    </V2Shell>
  );
}
