import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { V2LandingPage } from '../pages/V2LandingPage';
import { V2RegionsPage } from '../pages/V2RegionsPage';
import { V2RegionPage } from '../pages/V2RegionPage';
import { V2NotFoundPage } from '../pages/V2NotFoundPage';
import { V2PeoplesPage } from '../pages/V2PeoplesPage';
import { V2FactionsPage } from '../pages/V2FactionsPage';
import { V2ProfilePage } from '../pages/V2ProfilePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

// V1 (Classic) only exists in dev and preview builds. In a public build this constant is false, the branch is
// removed by the bundler, and the V1 pages are not part of the output at all.
const V1Routes = __V1_ENABLED__ ? lazy(() => import('./V1Routes')) : null;

export function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="v2" element={<V2LandingPage />} />
        <Route path="v2/regions" element={<V2RegionsPage />} />
        <Route path="v2/regions/:slug" element={<V2RegionPage />} />
        <Route path="v2/peoples" element={<V2PeoplesPage />} />
        <Route path="v2/peoples/:slug" element={<V2ProfilePage kind="peoples" />} />
        <Route path="v2/factions" element={<V2FactionsPage />} />
        <Route path="v2/factions/:slug" element={<V2ProfilePage kind="factions" />} />
        <Route path="v2/*" element={<V2NotFoundPage />} />
        {V1Routes ? (
          <Route path="/*" element={<Suspense fallback={null}><V1Routes /></Suspense>} />
        ) : (
          <>
            <Route path="/" element={<Navigate to="/v2" replace />} />
            <Route path="*" element={<V2NotFoundPage />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}
