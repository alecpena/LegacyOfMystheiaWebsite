import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { HomePage } from '../pages/HomePage';
import { ArticlePage } from '../pages/ArticlePage';
import { CategoryPage } from '../pages/CategoryPage';
import { ArchivePage } from '../pages/ArchivePage';
import { SearchPage } from '../pages/SearchPage';
import { MapPage } from '../pages/MapPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { V2LandingPage } from '../pages/V2LandingPage';
import { V2RegionsPage } from '../pages/V2RegionsPage';
import { V2RegionPage } from '../pages/V2RegionPage';
import { V2NotFoundPage } from '../pages/V2NotFoundPage';
import { V2PeoplesPage } from '../pages/V2PeoplesPage';
import { V2FactionsPage } from '../pages/V2FactionsPage';
import { V2ProfilePage } from '../pages/V2ProfilePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        {/* V2 UI landing page: standalone shell, V1 routes below are unchanged. */}
        <Route path="v2" element={<V2LandingPage />} />
        <Route path="v2/regions" element={<V2RegionsPage />} />
        <Route path="v2/regions/:slug" element={<V2RegionPage />} />
        <Route path="v2/peoples" element={<V2PeoplesPage />} />
        <Route path="v2/peoples/:slug" element={<V2ProfilePage kind="peoples" />} />
        <Route path="v2/factions" element={<V2FactionsPage />} />
        <Route path="v2/factions/:slug" element={<V2ProfilePage kind="factions" />} />
        <Route path="v2/*" element={<V2NotFoundPage />} />
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="article/:slug" element={<ArticlePage />} />
          <Route path="category/:id" element={<CategoryPage />} />
          <Route path="archive" element={<ArchivePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="map" element={<MapPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
