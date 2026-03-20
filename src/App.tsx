import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import AnmeldungenPage from '@/pages/AnmeldungenPage';
import KursleiterPage from '@/pages/KursleiterPage';
import KursePage from '@/pages/KursePage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="anmeldungen" element={<AnmeldungenPage />} />
            <Route path="kursleiter" element={<KursleiterPage />} />
            <Route path="kurse" element={<KursePage />} />
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
