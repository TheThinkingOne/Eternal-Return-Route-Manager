import { useNavigate } from "react-router-dom";

export default function AdminDashboardPage() {
  const navigate = useNavigate();

  return (
    <div className="er-admin-stack">
      <section className="er-admin-hero">
        <span className="er-kicker">ROOT MANAGER ADMIN</span>
        <h1>관리자 대시보드</h1>
        <p>
          배포 후 패치 대응을 위해 데이터 동기화, 이미지 업로드, 수동 아이템 추가를 처리합니다.
        </p>
      </section>

      <div className="er-admin-card-grid">
        <button className="er-admin-action-card" onClick={() => navigate("/admin/sync")}>
          <strong>데이터 동기화</strong>
          <span>캐릭터, 아이템, 지역 스폰 API 동기화 버튼 모음</span>
        </button>

        <button className="er-admin-action-card" onClick={() => navigate("/admin/assets")}>
          <strong>이미지 관리</strong>
          <span>캐릭터, 아이템, 야생동물 png 업로드/교체/삭제</span>
        </button>

        <button className="er-admin-action-card" onClick={() => navigate("/admin/items")}>
          <strong>아이템 수동 추가</strong>
          <span>신규 재료 또는 장착 아이템을 craft/equip 테이블에 저장</span>
        </button>
      </div>
    </div>
  );
}
