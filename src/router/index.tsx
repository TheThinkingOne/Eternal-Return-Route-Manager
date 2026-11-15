import { createBrowserRouter } from "react-router-dom";
import App from "../App";

import LumiaRootMakePage from "../pages/LumiaRouteMakePage";
import CharDBPage from "../pages/CharacterDBPage";
import CharacterDBDetailPage from "../pages/CharacterDBDetailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <div style={{ color: "#fff", padding: 20 }}>메인</div>,
      },

      // ✅ 루트 제작
      { path: "root-maker", element: <LumiaRootMakePage /> },

      // ✅ 캐릭터 DB 목록
      { path: "characters", element: <CharDBPage /> },

      // ✅ 캐릭터 DB 상세
      {
        path: "character-db/:characterNum",
        element: <CharacterDBDetailPage />,
      },
    ],
  },
]);
