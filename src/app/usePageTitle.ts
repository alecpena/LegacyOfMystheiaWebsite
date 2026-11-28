import { useEffect } from 'react';

const SITE = 'Legacy of Mystheia — The World Archive';

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
  }, [title]);
}
