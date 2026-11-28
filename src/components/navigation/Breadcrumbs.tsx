import { Link } from 'react-router-dom';

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link to="/">Archive</Link></li>
        {trail.map((c, i) => (
          <li key={c.label} aria-current={i === trail.length - 1 ? 'page' : undefined}>
            {c.to && i < trail.length - 1 ? <Link to={c.to}>{c.label}</Link> : c.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}
