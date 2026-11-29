import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Dices } from 'lucide-react';
import { articleById, articles } from '../data/archive';
import { progressOf, surpriseId, type Progress } from '../data/readerState';
import { v2PathFor } from './config';
import { reader, useReader } from './reader';
import type { Article } from '../types/article';

const allIds = articles.map((a) => a.id);

/** Reading progress as an accessible meter. */
export function ProgressMeter({ progress, label, small = false }: { progress: Progress; label: string; small?: boolean }) {
  return (
    <div className={`v2-meter${small ? ' small' : ''}`}>
      <div className="v2-meter-top"><span>{label}</span><b>{progress.explored} of {progress.total}</b></div>
      <div className="v2-meter-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.explored} aria-valuetext={`${progress.explored} of ${progress.total} entries`}>
        <span style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  );
}

/** Opens a random entry the reader hasn't read yet (any entry once they've read them all). */
export function SurpriseButton({ className = 'v2-btn ghost' }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" className={className} onClick={() => {
      const id = surpriseId(reader.get(), allIds);
      const a = id ? articleById.get(id) : undefined;
      if (a) navigate(v2PathFor(a));
    }}>
      <Dices size={15} aria-hidden="true" /> Surprise me
    </button>
  );
}

export const entriesFor = (ids: string[]): Article[] => ids.map((id) => articleById.get(id)).filter((a): a is Article => !!a);

/** Landing-page strip for returning readers: where they left off and how much they have explored. Hidden until they have read something. */
export function ContinueStrip() {
  const state = useReader();
  const progress = progressOf(state, allIds);
  const last = entriesFor(state.recent)[0];
  if (progress.explored === 0 || !last) return null;
  return (
    <section className="v2-section v2-continue" aria-labelledby="v2-continue-h">
      <div className="v2-wrap">
        <div className="v2-continue-card">
          <div>
            <div className="v2-eyebrow">Welcome back</div>
            <h2 id="v2-continue-h">Continue your journey</h2>
            <p className="v2-lede">You left off at <Link className="v2-inline" to={v2PathFor(last)}>{last.title}</Link>.</p>
            <div className="v2-cta-row v2-left">
              <Link className="v2-btn" to={v2PathFor(last)}>Continue reading <ArrowRight size={16} aria-hidden="true" /></Link>
              <SurpriseButton />
              <Link className="v2-btn ghost" to="/v2/journey">Your journey</Link>
            </div>
          </div>
          <ProgressMeter progress={progress} label="Entries explored" />
        </div>
      </div>
    </section>
  );
}
