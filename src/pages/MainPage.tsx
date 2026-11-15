import { useNavigate } from "react-router-dom";
import MenuCard from "../components/MenuCard";

export default function MainPage() {
  const nav = useNavigate();

  return (
    <div className="er-page">
      <section className="er-hero">
        <span className="er-kicker">ETERNAL RETURN ROUTE LAB</span>
        <h1 className="er-title">
          루트와 캐릭터 데이터를 <em>한 화면에서</em> 관리합니다
        </h1>
        <p className="er-subtitle">
          캐릭터별 무기군, 영웅 장비 루트, 전설·초월 후반 아이템 계획,
          지역 채집/동물 정보를 연결해 나가기 위한 이터널 리턴 도우미 사이트 입니다.
        </p>
        <div className="er-hero-actions">
          <button className="er-button" onClick={() => nav("/root-maker")}>
            루트 제작하기
          </button>
          <button className="er-button-ghost" onClick={() => nav("/characters")}>
            캐릭터 DB 보기
          </button>
        </div>
      </section>

      <section className="er-section-head">
        <div>
          <h2 className="er-section-title">관리 메뉴</h2>
          <p className="er-section-desc">
            루트 제작 및 캐릭터 DB를 확인하세요.
          </p>
        </div>
        {/* <span className="er-status-pill">루트 제작 및 캐릭터 DB를 확인하세요.</span> */}
      </section>

      <div className="er-grid er-menu-grid">
        <MenuCard
          index="01"
          title="캐릭터 루트 제작"
          desc="실험체와 무기군을 고르고 실제 인게임과 똑같이 장비 루트를 제작합니다."
          status="ROUTE MAKER"
          onClick={() => nav("/root-maker")}
        />
        <MenuCard
          index="02"
          title="3인 팀 루트 제작"
          desc="세 실험체의 영웅 장비를 선택하고 공통 합류 지역, 재료 공유와 배달을 고려한 팀 루트를 추천합니다."
          status="TEAM ROUTE MAKER"
          onClick={() => nav("/team-root-maker")}
        />
        <MenuCard
          index="03"
          title="코발트 프로토콜"
          desc="코발트 전용 캐릭터 보정, 인퓨전, 특수 능력치를 확인할 페이지입니다."
          status="준비 중"
          onClick={() => nav("/cobalt")}
        />
        <MenuCard
          index="04"
          title="캐릭터 DB"
          desc="실험체 기본 능력치와 무기 숙련도 성장값을 카드형 UI로 조회합니다."
          status="CHARACTER DATABASE"
          onClick={() => nav("/characters")}
        />
        <MenuCard
          index="05"
          title="지역별 야생동물"
          desc="루미아 섬 각 지역의 일반/변이 야생동물 수, 크레딧, 생성 주기를 확인합니다."
          status="WILDLIFE MAP"
          onClick={() => nav("/lumia/animal-spawns")}
        />
      </div>
    </div>
  );
}
