import { NavLink, Outlet, useNavigate } from "react-router-dom";

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("adminAccessToken");
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-mark">ER</div>
          <div>
            <strong>관리자 콘솔</strong>
            <span>Root Manager Admin</span>
          </div>
        </div>

        <nav className="admin-nav">
          <NavLink to="/admin" end>
            대시보드
          </NavLink>
          <NavLink to="/admin/sync">
            데이터 동기화
          </NavLink>
          <NavLink to="/admin/assets">
            이미지 관리
          </NavLink>
          <NavLink to="/admin/items">
            아이템 관리
          </NavLink>
        </nav>

        <button
          type="button"
          className="admin-logout-button"
          onClick={handleLogout}
        >
          로그아웃
        </button>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}