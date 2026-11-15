import { useState } from "react";

import { runAdminSync } from "../../api/adminApi";
import type { AdminSyncResult } from "../../api/adminApi";

const syncActions = [
  {
    title: "캐릭터 전체 동기화",
    desc: "캐릭터 기본 정보, 한글명, 무기군, 사거리 마스터 데이터를 적용합니다.",
    path: "/admin/sync/characters",
  },
  {
    title: "캐릭터 한글명 동기화",
    desc: "l10n 기준으로 캐릭터 한글명만 다시 반영합니다.",
    path: "/admin/sync/characters/korean-names",
  },
  {
    title: "캐릭터 무기군/사거리 적용",
    desc: "CharacterMastery와 사거리 마스터 데이터를 다시 적용합니다.",
    path: "/admin/sync/characters/masteries",
  },
  {
    title: "캐릭터 사거리만 적용",
    desc: "직접 관리하는 기본공격 사거리 마스터 데이터만 재적용합니다.",
    path: "/admin/sync/characters/ranges",
  },
  {
    title: "무기 아이템 동기화",
    desc: "Open API 무기 아이템 데이터를 갱신합니다.",
    path: "/admin/sync/items/weapons",
  },
  {
    title: "방어구 아이템 동기화",
    desc: "Open API 방어구 아이템 데이터를 갱신합니다.",
    path: "/admin/sync/items/armors",
  },
  {
    title: "아이템 전체 동기화",
    desc: "무기와 방어구 아이템 데이터를 모두 갱신합니다.",
    path: "/admin/sync/items/all",
  },
  {
    title: "지역 아이템 스폰 갱신",
    desc: "지역별 상자 재료 스폰 데이터를 다시 적재합니다.",
    path: "/admin/sync/item-spawns",
  },
  {
    title: "전체 동기화",
    desc: "캐릭터, 무기군, 사거리, 아이템, 지역 드랍 정보를 한 번에 갱신합니다.",
    path: "/admin/sync/all",
    danger: true,
  },
];

export default function AdminSyncPage() {
  const [runningPath, setRunningPath] = useState<string | null>(null);
  const [result, setResult] = useState<AdminSyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRun = async (path: string) => {
    setRunningPath(path);
    setError(null);
    setResult(null);

    try {
      const response = await runAdminSync(path);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "동기화 실패");
    } finally {
      setRunningPath(null);
    }
  };

  return (
    <div className="er-admin-stack">
      <section className="er-admin-section-head">
        <div>
          <span className="er-kicker">SYNC</span>
          <h1>데이터 동기화</h1>
          <p>Postman에서 호출하던 관리자 동기화 API를 버튼으로 실행합니다.</p>
        </div>
      </section>

      <div className="er-admin-sync-grid">
        {syncActions.map((action) => (
          <article className="er-admin-panel" key={action.path}>
            <h3>{action.title}</h3>
            <p>{action.desc}</p>
            <code>{action.path}</code>
            <button
              className={action.danger ? "er-admin-danger-button" : "er-button"}
              disabled={runningPath != null}
              onClick={() => handleRun(action.path)}
            >
              {runningPath === action.path ? "실행 중..." : "실행"}
            </button>
          </article>
        ))}
      </div>

      {error && <div className="er-admin-alert error">{error}</div>}

      {result && (
        <section className="er-admin-result-box">
          <h3>실행 결과</h3>
          <div className="er-admin-result-grid">
            <span>성공 여부</span>
            <strong>{result.success ? "성공" : "실패"}</strong>
            <span>대상</span>
            <strong>{result.target}</strong>
            <span>메시지</span>
            <strong>{result.message}</strong>
            <span>영향 수</span>
            <strong>{result.affectedCount ?? "-"}</strong>
            <span>실행 시각</span>
            <strong>{result.executedAt ?? "-"}</strong>
          </div>
        </section>
      )}
    </div>
  );
}
