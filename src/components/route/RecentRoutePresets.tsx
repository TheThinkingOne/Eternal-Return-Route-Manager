import { useEffect, useState } from "react";
import {
  fetchLateGameItemOptions, fetchRouteItemOptions,
  type RouteCharacterOption, type RouteItemOptionResponse,
} from "../../api/routeMakerApi";
import ItemHoverTooltip from "../item/ItemHoverTooltip";
import {
  ROUTE_PRESET_SLOTS, hydrateRoutePresetImages,
  type RoutePreset, type RoutePresetMode, type RoutePresetPlayer, type RoutePresetSlot,
} from "../../utils/routePresetStorage";
import { presetImagesFromOptions, weaponTypeName } from "../../utils/presetItemImages";
import "../../styles/route-presets.css";

type Props = {
  mode: RoutePresetMode;
  presets: RoutePreset[];
  characters: RouteCharacterOption[];
  busyId: string | null;
  onRestore: (preset: RoutePreset) => void;
  onDelete: (id: string) => void;
};

type Phase = "epic" | "late";
/** Legacy preset image metadata is recovered once per character/weapon/phase, then persisted. */
const optionRequests = new Map<string, Promise<RouteItemOptionResponse>>();
function fetchCachedOptions(player: RoutePresetPlayer, phase: Phase) {
  const key = `${player.characterNum}|${player.weaponType}|${phase}`;
  let task = optionRequests.get(key);
  if (!task) {
    task = (phase === "epic" ? fetchRouteItemOptions : fetchLateGameItemOptions)(player.characterNum, player.weaponType)
      .catch(error => { optionRequests.delete(key); throw error; });
    optionRequests.set(key, task);
  }
  return task;
}

function PreviewImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  return !src || failed ? <span className="er-preset-thumb-fallback" aria-hidden="true">?</span> :
    <img src={src} alt={name} width={34} height={34} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

function photoKey(presetId: string, index: number, phase: Phase, slot: RoutePresetSlot) {
  return `${presetId}/${index}/${phase}/${slot}`;
}

export default function RecentRoutePresets({ mode, presets, characters, busyId, onRestore, onDelete }: Props) {
  const [legacyImages, setLegacyImages] = useState<Record<string, string | null>>({});

  useEffect(() => {
    let active = true;
    // 오래된 기록에는 이미지 경로가 없다. 장비 선택지 API에서만 복구한다.
    // 이후 localStorage에 보완하므로 상세 아이템 API를 5개씩 호출하지 않는다.
    for (const preset of presets) {
      preset.players.forEach((player, index) => {
        const phases: Phase[] = ["epic", "late"];
        for (const phase of phases) {
          if (player.displayImages?.[phase]) continue;
          if (phase === "late" && !ROUTE_PRESET_SLOTS.some(slot => player.late[slot] !== null)) continue;
          void fetchCachedOptions(player, phase).then(options => {
            if (!active) return;
            const images = presetImagesFromOptions(player[phase], options, player.weaponType);
            hydrateRoutePresetImages(preset.id, mode, index, { [phase]: images });
            const updates: Record<string, string | null> = {};
            for (const slot of ROUTE_PRESET_SLOTS) {
              updates[photoKey(preset.id, index, phase, slot)] = images[slot];
            }
            setLegacyImages(previous => ({ ...previous, ...updates }));
          }).catch(() => { /* 저장 기록은 그대로 남기고 이미지만 물음표로 표시 */ });
        }
      });
    }
    return () => { active = false; };
  }, [mode, presets]);

  return <section className="er-recent-presets" aria-label="최근 루트 검색 기록">
    <div className="er-recent-presets-head">
      <div>
        <h2>최근 루트 검색 기록</h2>
        <p>장비 이미지에 마우스를 올리면 스펙·제작재료를 볼 수 있습니다. 기록을 누르면 현재 데이터로 검증 후 재검색 합니다.</p>
      </div>
      <span>{presets.length}/10개</span>
    </div>
    {!presets.length ? <p className="er-presets-empty">아직 저장한 검색 기록이 없습니다. 루트를 검색하면 자동으로 저장됩니다.</p> :
      <div className="er-preset-grid">{presets.map(preset => {
        const names = preset.players.map(p => {
          const c = characters.find(x => x.characterNum === p.characterNum);
          return c?.charKorName || c?.charName || `캐릭터 #${p.characterNum}`;
        });
        const epicCount = preset.players.reduce((n, p) => n + ROUTE_PRESET_SLOTS.filter(s => p.epic[s] !== null).length, 0);
        const lateCount = preset.players.reduce((n, p) => n + ROUTE_PRESET_SLOTS.filter(s => p.late[s] !== null).length, 0);
        return <div className="er-preset-entry" key={preset.id}>
          <button type="button" className="er-preset-load" disabled={busyId !== null}
            onClick={() => onRestore(preset)} title="선택한 장비 세팅을 복원하고 루트 다시 검색"
            aria-label={`${names.join(", ")} 최근 루트 검색 기록 불러와 검색`}>
            <strong>{names.join(mode === "SOLO" ? "" : " · ")}</strong>
            <small>{preset.players.map(p => {
              const c = characters.find(x => x.characterNum === p.characterNum);
              return c?.weaponTypes.find(w => w.weaponType === p.weaponType)?.weaponTypeKorName || weaponTypeName(p.weaponType);
            }).join(" / ")} · 영웅 {epicCount}개{lateCount ? ` · 후반 ${lateCount}개` : ""}</small>
            <div className="er-preset-players">
              {preset.players.map((player, index) => <div className="er-preset-player" key={`${preset.id}-${index}`}>
                {mode === "TEAM" && <span className="er-preset-player-marker">{index + 1}P</span>}
                {(["epic", "late"] as const).map(phase => {
                  const selected = ROUTE_PRESET_SLOTS.filter(slot => player[phase][slot] !== null);
                  if (!selected.length) return null;
                  return <span className="er-preset-gear-group" key={phase}>
                    <span className="er-preset-gear-label">{phase === "late" ? "후반" : "영웅"}</span>
                    {selected.map(slot => {
                      const code = player[phase][slot]!;
                      const name = player.displayNames?.[phase][slot] || `아이템 #${code}`;
                      const src = player.displayImages?.[phase]?.[slot] ?? legacyImages[photoKey(preset.id, index, phase, slot)] ?? null;
                      return <ItemHoverTooltip itemCode={code} key={`${phase}-${slot}`} className="er-preset-item-hover">
                        <span className={`er-preset-thumb ${phase === "late" ? "er-preset-thumb-late" : ""}`} aria-label={`${name} ${phase === "epic" ? "영웅" : "후반"} 장비`}>
                          <PreviewImage src={src} name={name} />
                        </span>
                      </ItemHoverTooltip>;
                    })}
                  </span>;
                })}
              </div>)}
            </div>
            <span className="er-preset-footer">
              <time dateTime={new Date(preset.searchedAt).toISOString()}>{new Date(preset.searchedAt).toLocaleString("ko-KR")}</time>
              <b>{busyId === preset.id ? "검증·검색 중..." : "불러와 검색 →"}</b>
            </span>
          </button>
          <button className="er-preset-delete" type="button" aria-label={`${names.join(" · ")} 검색 기록 삭제`}
            title="이 기록 삭제" disabled={busyId !== null} onClick={() => onDelete(preset.id)}>×</button>
        </div>;
      })}</div>}
    <p className="er-preset-note">장비 세팅과 이미지 경로만 이 브라우저에 저장합니다. 게임 패치로 변경된 장비는 재검색 전에 유효성 검사를 시행합니다.</p>
  </section>;
}
