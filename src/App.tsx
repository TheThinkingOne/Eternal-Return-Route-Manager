import { BrowserRouter, Route, Routes } from "react-router-dom";

import AppShell from "./components/layout/AppShell";
import CharacterDBDetailPage from "./pages/CharacterDBDetailPage";
import CharacterDBPage from "./pages/CharacterDBPage";
import MainPage from "./pages/MainPage";
import RootMakerPage from "./pages/LumiaRouteMakePage";
import LumiaAnimalSpawnPage from "./pages/LumiaAnimalSpawnPage";

import AdminGuard from "./components/admin/AdminGuard";
import AdminLayout from "./components/admin/AdminLayout";
import AdminAssetPage from "./pages/admin/AdminAssetPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminItemsPage from "./pages/admin/AdminItemsPage";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminSyncPage from "./pages/admin/AdminSyncPage";

import TeamRouteMakePage from "./pages/TeamRouteMakePage";


function CobaltPage() {
  return (
    <div className="er-page">
      <section className="er-hero">
        <span className="er-kicker">COBALT PROTOCOL</span>
        <h1 className="er-title">코발트 정보 페이지</h1>
        <p className="er-subtitle">
          코발트 전용 캐릭터 보정, 인퓨전, 능력치 정보
        </p>
      </section>
    </div>
  );
}

function PublicPage({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
          <Route
  path="/team-root-maker"
  element={
    <PublicPage>
      <TeamRouteMakePage />
    </PublicPage>
  }
/>
        {/* 일반 사용자 페이지 */}
        <Route
          path="/"
          element={
            <PublicPage>
              <MainPage />
            </PublicPage>
          }
        />

        <Route
          path="/root-maker"
          element={
            <PublicPage>
              <RootMakerPage />
            </PublicPage>
          }
        />

        <Route
          path="/cobalt"
          element={
            <PublicPage>
              <CobaltPage />
            </PublicPage>
          }
        />

        <Route
          path="/characters"
          element={
            <PublicPage>
              <CharacterDBPage />
            </PublicPage>
          }
        />

        <Route
          path="/character-db/:characterNum"
          element={
            <PublicPage>
              <CharacterDBDetailPage />
            </PublicPage>
          }
        />

        <Route
          path="/lumia/animal-spawns"
          element={
            <PublicPage>
              <LumiaAnimalSpawnPage />
            </PublicPage>
          }
        />

        {/* 관리자 로그인은 보호하지 않음 */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* 관리자 페이지 */}
        <Route
          path="/admin"
          element={
            <AdminGuard>
              <AdminLayout />
            </AdminGuard>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="sync" element={<AdminSyncPage />} />
          <Route path="assets" element={<AdminAssetPage />} />
          <Route path="items" element={<AdminItemsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}