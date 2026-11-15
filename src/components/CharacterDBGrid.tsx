import type { CharDBListItem } from "../api/characterDbApi";

type Props = {
  characters: CharDBListItem[];
  selectedCharacterNum?: number | null;
  onSelect?: (c: CharDBListItem) => void;
};

export default function CharDBGrid({
  characters,
  selectedCharacterNum,
  onSelect,
}: Props) {
  return (
    <div className="er-character-grid">
      {characters.map((c) => {
        const name = c.charKorName || c.charName;

        return (
          <button
            key={c.characterNum}
            className={
              "er-character-card" +
              (selectedCharacterNum === c.characterNum ? " active" : "")
            }
            onClick={() => onSelect?.(c)}
            title={`${name} (${c.charCode})`}
          >
            <span className="er-character-card-code">#{c.characterNum}</span>
            <img
              src={c.portraitUrl || "/assets/characters/default.png"}
              alt={name}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src = "/assets/characters/default.png";
              }}
            />
            <div className="er-character-card-name">{name}</div>
          </button>
        );
      })}
    </div>
  );
}
