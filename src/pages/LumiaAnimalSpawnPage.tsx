import { useEffect, useMemo, useState } from "react";
import {
  fetchAllRegionAnimalSpawns,
  type AnimalSpawnInfo,
  type RegionAnimalSpawnResponse,
} from "../api/animalSpawnApi";

type CategoryFilter = "ALL" | "NORMAL" | "MUTANT";

const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "전체" },
  { value: "NORMAL", label: "일반" },
  { value: "MUTANT", label: "변이" },
];

export default function LumiaAnimalSpawnPage() {
  const [regions, setRegions] = useState<RegionAnimalSpawnResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");

  useEffect(() => {
    let mounted = true;

    async function loadAnimalSpawns() {
      try {
        setLoading(true);
        setError(null);

        const data = await fetchAllRegionAnimalSpawns();

        if (!mounted) {
          return;
        }

        setRegions(data);
      } catch (err) {
        console.error(err);

        if (!mounted) {
          return;
        }

        setError("지역별 야생동물 정보를 불러오지 못했습니다.");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadAnimalSpawns();

    return () => {
      mounted = false;
    };
  }, []);

  const filteredRegions = useMemo(() => {
    const query = normalizeSearchText(keyword);

    return regions
      .map((region) => {
        const categoryAnimals = region.animals.filter((animal) =>
          matchesCategory(animal, categoryFilter),
        );

        if (!query) {
          return categoryAnimals.length > 0
            ? { ...region, animals: categoryAnimals }
            : null;
        }

        const regionName = region.regionNameKor || region.regionName;
        const regionMatched = normalizeSearchText(regionName).includes(query)
          || String(region.areaCode).includes(query);

        if (regionMatched) {
          return categoryAnimals.length > 0
            ? { ...region, animals: categoryAnimals }
            : null;
        }

        const matchedAnimals = categoryAnimals.filter((animal) =>
          animalMatchesKeyword(animal, query),
        );

        return matchedAnimals.length > 0
          ? { ...region, animals: matchedAnimals }
          : null;
      })
      .filter((region): region is RegionAnimalSpawnResponse => region != null);
  }, [regions, keyword, categoryFilter]);

  const summary = useMemo(() => {
    const visibleAnimals = filteredRegions.flatMap((region) => region.animals);
    const totalSpawnCount = visibleAnimals.reduce(
      (sum, animal) => sum + animal.spawnCount,
      0,
    );
    const uniqueAnimalCount = new Set(
      visibleAnimals.map((animal) => animal.animalType),
    ).size;
    const totalKillerCredit = visibleAnimals.reduce(
      (sum, animal) => sum + animal.killerCredit * animal.spawnCount,
      0,
    );
    const totalTeamCredit = visibleAnimals.reduce(
      (sum, animal) => sum + getTeamCredit(animal) * animal.spawnCount,
      0,
    );

    return {
      visibleRegionCount: filteredRegions.length,
      totalSpawnCount,
      uniqueAnimalCount,
      totalKillerCredit,
      totalTeamCredit,
    };
  }, [filteredRegions]);

  return (
    <div className="er-page er-animal-spawn-page">
      <section className="er-hero er-animal-hero">
        <span className="er-kicker">LUMIA ISLAND WILD ANIMAL INFO</span>
        <h1 className="er-title">지역별 야생동물 스폰</h1>
        <p className="er-subtitle">
          루미아 섬 지역마다 등장하는 일반/변이 야생동물 수, 처치 크레딧,
          최초 생성 시간과 재생성 주기를 확인합니다. 
        </p>
      </section>

      <section className="er-animal-summary-grid" aria-label="야생동물 요약">
        <SummaryCard label="표시 지역" value={`${summary.visibleRegionCount}곳`} />
        <SummaryCard label="총 스폰 수" value={`${summary.totalSpawnCount}마리`} />
        <SummaryCard label="동물 종류" value={`${summary.uniqueAnimalCount}종`} />
        <SummaryCard
          label="처치자/팀 크레딧"
          value={`${summary.totalKillerCredit} / ${summary.totalTeamCredit}`}
        />
      </section>

      <section className="er-root-block er-animal-filter-block">
        <div className="er-section-head">
          <div>
            <h2 className="er-section-title">야생동물 목록</h2>
            <p className="er-section-desc">
              지역명이나 야생동물 이름으로 검색하고, 일반/변이 동물만 따로 볼 수 있습니다.
            </p>
          </div>
          {/* <span className="er-status-pill">GET /api/lumia/animal-spawns</span> */}
        </div>

        <div className="er-toolbar er-animal-toolbar">
          <input
            className="er-search"
            type="search"
            placeholder="지역명, 동물명 검색"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />

          <div className="er-chip-row">
            {CATEGORY_FILTERS.map((filter) => (
              <button
                key={filter.value}
                className={"er-chip" + (categoryFilter === filter.value ? " active" : "")}
                onClick={() => setCategoryFilter(filter.value)}
                type="button"
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {loading && <div className="er-loading">야생동물 정보를 불러오는 중...</div>}
        {error && <div className="er-error">{error}</div>}
        {!loading && !error && filteredRegions.length === 0 && (
          <div className="er-empty">조건에 맞는 야생동물 스폰 정보가 없습니다.</div>
        )}

        {!loading && !error && filteredRegions.length > 0 && (
          <div className="er-animal-region-grid">
            {filteredRegions.map((region) => (
              <RegionAnimalCard key={region.areaCode} region={region} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="er-animal-summary-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function RegionAnimalCard({ region }: { region: RegionAnimalSpawnResponse }) {
  const regionName = region.regionNameKor || region.regionName;
  const totalSpawnCount = region.animals.reduce(
    (sum, animal) => sum + animal.spawnCount,
    0,
  );
  const totalKillerCredit = region.animals.reduce(
    (sum, animal) => sum + animal.killerCredit * animal.spawnCount,
    0,
  );
  const totalTeamCredit = region.animals.reduce(
    (sum, animal) => sum + getTeamCredit(animal) * animal.spawnCount,
    0,
  );

  return (
    <article className="er-animal-region-card">
      <header className="er-animal-region-head">
        <div>
          {/* <span className="er-animal-area-code">Area {region.areaCode}</span> */}
          <h3>{regionName}</h3>
        </div>
        <div className="er-animal-region-total">
          <strong>{totalSpawnCount}</strong>
          <span>마리</span>
        </div>
      </header>

      <div className="er-animal-region-credit">
        <span>처치자 {totalKillerCredit} 크레딧</span>
        <span>팀 {totalTeamCredit} 크레딧</span>
      </div>

      <div className="er-animal-list">
        {region.animals.map((animal) => (
          <AnimalSpawnRow key={animal.animalType} animal={animal} />
        ))}
      </div>
    </article>
  );
}

function AnimalSpawnRow({ animal }: { animal: AnimalSpawnInfo }) {
  const category = getAnimalCategory(animal);
  const categoryLabel = toCategoryKorName(category);
  const teamCredit = getTeamCredit(animal);

  return (
    <div className="er-animal-row">
      <div className="er-animal-main">
        <AnimalAvatar animal={animal} />
        <div className="er-animal-name-box">
          <strong>{animal.animalNameKor}</strong>
          <span>{animal.animalNameEn || animal.animalType}</span>
        </div>
      </div>

      <div className="er-animal-count-box">
        <strong>{animal.spawnCount}</strong>
        <span>마리</span>
      </div>

      <div className="er-animal-meta-grid">
        <span className={"er-animal-category category-" + category.toLowerCase()}>
          {categoryLabel}
        </span>
        <span>처치자 {animal.killerCredit}</span>
        <span>팀 {teamCredit}</span>
        <span>{animal.firstSpawnTimeText + "에 처음 생성" || "최초 생성 정보 없음"}</span>
        <span>{animal.respawnCycleText || "재생성 정보 없음"}</span>
      </div>
    </div>
  );
}

function AnimalAvatar({ animal }: { animal: AnimalSpawnInfo }) {
  const fallback = animal.animalNameKor?.slice(0, 1) || "?";

  return (
    <span className="er-animal-avatar" data-fallback={fallback}>
      {animal.imageUrl && (
        <img
          src={animal.imageUrl}
          alt={animal.animalNameKor}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
    </span>
  );
}

function normalizeSearchText(value: string | number | null | undefined) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function animalMatchesKeyword(animal: AnimalSpawnInfo, query: string) {
  return [
    animal.animalType,
    animal.animalNameKor,
    animal.animalNameEn,
    animal.spawnCategory,
  ]
    .filter(Boolean)
    .some((value) => normalizeSearchText(value).includes(query));
}

function matchesCategory(animal: AnimalSpawnInfo, filter: CategoryFilter) {
  if (filter === "ALL") {
    return true;
  }

  return getAnimalCategory(animal) === filter;
}

function getAnimalCategory(animal: AnimalSpawnInfo): CategoryFilter | "WEATHER_ONLY" | "SPECIAL_OBJECT" {
  const category = (animal.spawnCategory || "").toUpperCase();

  if (category === "NORMAL" || category === "MUTANT") {
    return category;
  }

  if (category === "WEATHER_ONLY" || category === "SPECIAL_OBJECT") {
    return category;
  }

  return animal.animalType?.startsWith("MUTANT") ? "MUTANT" : "NORMAL";
}

function toCategoryKorName(category: ReturnType<typeof getAnimalCategory>) {
  switch (category) {
    case "MUTANT":
      return "변이";
    case "WEATHER_ONLY":
      return "날씨 전용";
    case "SPECIAL_OBJECT":
      return "특수";
    case "NORMAL":
    default:
      return "일반";
  }
}

function getTeamCredit(animal: AnimalSpawnInfo) {
  return animal.teammateCredit ?? animal.teamCredit ?? 0;
}
