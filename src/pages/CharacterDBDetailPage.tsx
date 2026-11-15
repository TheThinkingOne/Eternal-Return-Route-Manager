import { useNavigate, useParams } from "react-router-dom";
import { useCharDBDetail } from "../hooks/useCharacterDBDetail";
import { getWeaponTypeKorName } from "../utils/weaponTypeUtil";

type WeaponRow = {
  label: string;
  value: string;
  muted?: boolean;
};

export default function CharDBDetailPage() {
  const navigate = useNavigate();
  const { characterNum } = useParams();
  const num = characterNum ? Number(characterNum) : null;

  const { data, loading, error } = useCharDBDetail(num);

  const fmt = (n: number | null | undefined) => {
    if (n === null || n === undefined) {
      return "-";
    }

    if (Number.isInteger(n)) {
      return String(n);
    }

    return n.toFixed(2).replace(/\.00$/, "");
  };

  const fmtMasteryValue = (
    value: number | null | undefined,
    statReady: boolean | null | undefined
  ) => {
    if (statReady === false) {
      return "준비중";
    }

    return fmt(value);
  };

  if (loading) {
    return (
      <div className="er-page">
        <div className="er-loading">상세 정보를 불러오는 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="er-page">
        <div className="er-error">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="er-page">
        <div className="er-empty">캐릭터 상세 데이터가 없습니다.</div>
      </div>
    );
  }

  const displayName = data.charKorName || data.charName;

  const weaponSections = (data.weaponStats ?? []).map((weaponStat) => {
    const statReady = weaponStat.statReady !== false;

    const rows: WeaponRow[] = [
      {
        label: "무기군 기본 공속",
        value: fmt(weaponStat.weaponBaseAttackSpeed),
      },
      {
        label: "무기군 기본 사거리",
        value: fmt(weaponStat.weaponBaseAttackRange),
      },
      {
        label: "최종 기본공격 사거리",
        value: fmt(weaponStat.displayAttackRange),
      },
      {
        label: "레벨 당 공격 속도",
        value: fmtMasteryValue(weaponStat.atkSpdPerLevel, weaponStat.statReady),
        muted: !statReady,
      },
      {
        label: "레벨 당 스킬 증폭",
        value: fmtMasteryValue(weaponStat.skillAmpPerLevel, weaponStat.statReady),
        muted: !statReady,
      },
      {
        label: "기본공격 증폭",
        value: fmtMasteryValue(weaponStat.atkAmpPerLevel, weaponStat.statReady),
        muted: !statReady,
      },
    ];

    return {
      weaponStat,
      rows,
    };
  });

  return (
    <div className="er-page">
      <button className="er-button-ghost" onClick={() => navigate("/characters")}>
        ← 목록으로
      </button>

      <section className="er-card er-detail-hero er-mt-16">
        <div className="er-detail-portrait">
          <img
            src={data.portraitUrl || "/assets/characters/default.png"}
            alt={displayName}
            onError={(e) => {
              e.currentTarget.src = "/assets/characters/default.png";
            }}
          />
        </div>

        <div>
          <span className="er-kicker">CHARACTER #{data.characterNum}</span>
          <h1 className="er-title">{displayName}</h1>
          <p className="er-subtitle">
            {data.charName}
          </p>

          <section className="er-section-head">
            <div>
              <h2 className="er-section-title">기본 능력치</h2>
              <p className="er-section-desc">
                1레벨 기준값에서 20레벨까지의 성장 결과를 표시합니다.
              </p>
            </div>
          </section>

          <div className="er-stat-grid">
            {data.basicStats.map((row) => (
              <div className="er-stat-card" key={row.label}>
                <div className="er-stat-label">{row.label}</div>
                <div className="er-stat-value">
                  {fmt(row.level1)} → {fmt(row.level20)}
                </div>
                <div className="er-stat-growth">+{fmt(row.growth)} / Lv</div>
              </div>
            ))}

            <div className="er-stat-card er-stat-card-accent">
              <div className="er-stat-label">무기 미장착 기본공격 사거리</div>
              <div className="er-stat-value">{fmt(data.baseAtkRange)}</div>
              <div className="er-stat-growth">캐릭터 자체 기준값</div>
            </div>
          </div>
        </div>
      </section>

      <section className="er-section-head">
        <div>
          <h2 className="er-section-title">무기 숙련도 / 기본공격 사거리</h2>
          <p className="er-section-desc">
            무기군 마스터 데이터와 캐릭터 자체 사거리를 조합해 표시합니다.
          </p>
        </div>
      </section>

      {weaponSections.length === 0 ? (
        <div className="er-empty">표시할 무기 정보가 없습니다.</div>
      ) : (
        <div className="er-grid er-menu-grid">
          {weaponSections.map(({ weaponStat, rows }) => (
            <article className="er-weapon-card" key={weaponStat.weaponType}>
              <div className="er-weapon-card-head">
                <div>
                  <div className="er-weapon-card-title">
                    {getWeaponTypeKorName(weaponStat.weaponType)}
                  </div>

                  {weaponStat.statReady === false && (
                    <span className="er-badge er-badge-warn">
                      숙련도 준비중
                    </span>
                  )}
                </div>

                {weaponStat.rangeReady === false && (
                  <span className="er-badge er-badge-muted">
                    사거리 미확인
                  </span>
                )}
              </div>

              {rows.map((row) => (
                <div className="er-weapon-row" key={row.label}>
                  <span>{row.label}</span>
                  <strong className={row.muted ? "er-text-muted" : ""}>
                    {row.value}
                  </strong>
                </div>
              ))}

              {weaponStat.attackRangeOverride !== null &&
                weaponStat.attackRangeOverride !== undefined && (
                  <div className="er-range-override">
                    단순 합산 대신 확인값 {fmt(weaponStat.attackRangeOverride)} 적용
                  </div>
                )}

              {weaponStat.attackRangeNote && (
                <div className="er-note-box">
                  <strong>사거리 특이사항</strong>
                  <p>{weaponStat.attackRangeNote}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}