import type { Character } from "../api/charApi";

type Props = {
  characters: Character[];
  selectedCharacterNum?: number | null;
  onSelect?: (c: Character) => void;
};

export default function CharacterGrid({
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
