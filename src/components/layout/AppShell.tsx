import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

export default function AppShell({ children }: Props) {
  return (
    <div className="er-shell">
      <header className="er-topbar">
        <div className="er-topbar-inner">
          <NavLink to="/" className="er-brand" aria-label="메인으로 이동">
            <span className="er-brand-mark">ER</span>
            <span>
              <span className="er-brand-title">
                Eternal Return <em>Manager</em>
              </span>
              <span className="er-brand-sub"> Eternal Return tool</span>
            </span>
          </NavLink>

          <nav className="er-nav" aria-label="주요 메뉴">
            <NavLink to="/" end className="er-nav-link">
              홈
            </NavLink>
            <NavLink to="/root-maker" className="er-nav-link">
              루트 제작
            </NavLink>
            <NavLink to="/team-root-maker" className="er-nav-link">
              팀 루트 제작
            </NavLink>
            <NavLink to="/characters" className="er-nav-link">
              캐릭터 DB
            </NavLink>
            <NavLink to="/lumia/animal-spawns" className="er-nav-link">
              야생동물 지도
            </NavLink>
            <NavLink to="/cobalt" className="er-nav-link">
              코발트
            </NavLink>
          </nav>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}
