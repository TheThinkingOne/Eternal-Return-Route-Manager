import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CharDBGrid from "../components/CharacterDBGrid";
import { useCharDBList } from "../hooks/useCharacterDBList";

export default function CharDBPage() {
  const { data, loading, error } = useCharDBList();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const filteredCharacters = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    if (!keyword) {
      return data;
    }

    return data.filter((character) => {
      const names = [
        character.charName,
        character.charKorName,
        character.charCode,
        String(character.characterNum),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return names.includes(keyword);
    });
  }, [data, query]);

  return (
    <div className="er-page">
      <section className="er-hero">
        <span className="er-kicker">CHARACTER DATABASE</span>
        <h1 className="er-title">실험체 DB</h1>
        <p className="er-subtitle">
          서버에서 동기화한 실험체 기본 정보와 상세 능력치를 조회합니다. 카드를
          선택하면 레벨 성장치와 무기 숙련도 정보를 확인할 수 있습니다.
        </p>
      </section>

      <section className="er-section-head">
        <div>
          <h2 className="er-section-title">실험체 목록</h2>
          <p className="er-section-desc">
            총 {data.length}명의 실험체 중 {filteredCharacters.length}명 표시
          </p>
        </div>
        <span className="er-status-pill">API /api/characterDB</span>
      </section>

      <div className="er-toolbar">
        <input
          className="er-search"
          type="search"
          placeholder="이름, 코드, 번호로 검색..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading && <div className="er-loading">캐릭터 DB를 불러오는 중...</div>}
      {error && <div className="er-error">{error}</div>}
      {!loading && !error && filteredCharacters.length === 0 && (
        <div className="er-empty">검색 결과가 없습니다.</div>
      )}
      {!loading && !error && filteredCharacters.length > 0 && (
        <CharDBGrid
          characters={filteredCharacters}
          onSelect={(character) =>
            navigate(`/character-db/${character.characterNum}`)
          }
        />
      )}
    </div>
  );
}
