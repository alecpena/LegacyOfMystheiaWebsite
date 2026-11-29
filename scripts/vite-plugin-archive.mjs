// Vite plugin exposing the filtered archive content as the virtual module "virtual:archive".
//
// Filtering happens HERE, at build time, so unpublished entries never reach the browser bundle
// (hiding them in the UI would not be enough: see plan section 7, "Public/private separation").
//
//   dev server          -> published + review   (so the author can preview; drafts stay out)
//   vite build          -> published only
//   ARCHIVE_INCLUDE_REVIEW=1 vite build -> published + review (a labelled, noindex preview build)
//   ARCHIVE_INCLUDE_DRAFTS=1            -> also drafts (local authoring only, never deploy)

import path from 'node:path';
import { loadContent, buildPayload } from './lib/content.mjs';

const VIRTUAL_ID = 'virtual:archive';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

export function archiveContentPlugin({ isDev }) {
  const root = process.cwd();
  const includeDrafts = process.env.ARCHIVE_INCLUDE_DRAFTS === '1';
  const includeReview = includeDrafts || process.env.ARCHIVE_INCLUDE_REVIEW === '1' || isDev;
  const contentDir = path.join(root, 'src', 'content');

  return {
    name: 'mystheia-archive-content',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      // Public builds are V2-only, so Classic-only text is stripped from the data rather than merely hidden.
      const built = buildPayload(loadContent(root), { includeReview, includeDrafts, stripClassic: !includeReview });
      const payload = {
        articles: built.articles,
        categories: built.categories,
        map: built.map,
        site: built.site,
        build: {
          mode: includeDrafts ? 'drafts' : includeReview ? 'preview' : 'public',
          withheld: built.withheld,
          generatedAt: new Date().toISOString().slice(0, 10),
        },
      };
      return `export default ${JSON.stringify(payload)};`;
    },
    configureServer(server) {
      server.watcher.add(contentDir);
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(contentDir)) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
        return [];
      }
    },
    transformIndexHtml(html) {
      // A preview build contains unreviewed material: keep it out of search engines.
      if (!isDev && includeReview) {
        return html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />');
      }
      return html;
    },
  };
}
