import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  fetchRouteCharacters,
  fetchRouteItemOptions,
  type RouteCharacterOption,
  type RouteEquipItemOption,
  type RouteItemOptionResponse,
} from "../api/routeMakerApi";
import {
  fetchTeamMeetingRegions, makeTeamRoutes,
  type TeamCandidate, type TeamDelivery, type TeamMemberPlan,
  type TeamOptimizationMode, type TeamPickup, type TeamRegion,
  type TeamRouteMakeResponse, type TeamTransfer,
} from "../api/teamRouteMakerApi";
import { MATERIAL_CATALOG } from "../data/materialCatalog";
import { searchAndSortCharacters } from "../utils/characterSearch";
import ItemHoverTooltip from "../components/item/ItemHoverTooltip";
import RecentRoutePresets from "../components/route/RecentRoutePresets";
import {
  emptyPresetGear, emptyPresetImages, listRecentRoutePresets, removeRecentRoutePreset, saveRecentRoutePreset,
  type RoutePreset, type RoutePresetPlayer,
} from "../utils/routePresetStorage";
import { presetGearFromSelection, presetNamesFromSelection, resolvePresetPlayer, validatePresetCharacter } from "../utils/routePresetValidation";
import { presetImagesFromSelection } from "../utils/presetItemImages";
import "../styles/team-route.css";

type Slot = "weapon" | "chest" | "head" | "arm" | "leg";
type MemberDraft = {
  characterNum: number | null;
  weaponType: string;
  selected: Record<Slot, RouteEquipItemOption | null>;
};
const SLOTS: { slot: Slot; label: string; optionKey: keyof RouteItemOptionResponse }[] = [
  { slot: "weapon", label: "무기", optionKey: "weaponOptions" },
  { slot: "chest", label: "옷", optionKey: "chestOptions" },
  { slot: "head", label: "머리", optionKey: "headOptions" },
  { slot: "arm", label: "팔", optionKey: "armOptions" },
  { slot: "leg", label: "다리", optionKey: "legOptions" },
];
const emptyGear = (): MemberDraft["selected"] => ({ weapon: null, chest: null, head: null, arm: null, leg: null });
const emptyMember = (): MemberDraft => ({ characterNum: null, weaponType: "", selected: emptyGear() });
const WEAPON_FOLDERS: Record<string, string> = {
  DAGGER: "dagger", ONE_HAND_SWORD: "dagger",
  TWO_HANDED_SWORD: "twohandedsword", TWO_HAND_SWORD: "twohandedsword",
  DUAL_SWORDS: "dualsword", ASSAULT_RIFLE: "assultrifle",
  SNIPER_RIFLE: "sniperrifle", DIRECT_FIRE: "shuriken", SHURIKEN: "shuriken",
  HIGH_ANGLE_FIRE: "throw", THROW: "throw", VF_ARM: "vfprosthetic",
  VF_PROSTHETIC: "vfprosthetic", CROSSBOW: "crossbow",
};
const WEAPON_NAMES: Record<string, string> = {
  HAMMER:"망치", BAT:"방망이", ARCANA:"아르카나", PISTOL:"권총", GLOVE:"글러브",
  GUITAR:"기타", DAGGER:"단검", AXE:"도끼", ASSAULT_RIFLE:"돌격소총",
  RAPIER:"레이피어", CROSSBOW:"석궁", DUAL_SWORDS:"쌍검", NUNCHAKU:"쌍절곤",
  SHURIKEN:"암기", DIRECT_FIRE:"암기", TWO_HANDED_SWORD:"양손검",
  SNIPER_RIFLE:"저격총", SPEAR:"창", WHIP:"채찍", CAMERA:"카메라",
  TONFA:"톤파", THROW:"투척", HIGH_ANGLE_FIRE:"투척", BOW:"활",
  VF_PROSTHETIC:"VF 의수", VF_ARM:"VF 의수",
};
function weaponName(code: string) { return WEAPON_NAMES[code] ?? code; }
function itemName(item: RouteEquipItemOption | null) {
  return item?.itemNameKor || item?.itemNameEn || (item ? `아이템 #${item.itemCode}` : "장비 선택");
}
function equipUrl(item: RouteEquipItemOption, slot: Slot, weaponType: string) {
  if (item.imageUrl) return item.imageUrl;
  const slug = item.slug || (item.itemNameEn || String(item.itemCode)).toLowerCase().replace(/[^a-z0-9]/g, "");
  // 팀 루트는 EPIC(보라템)만 사용한다. 이미지 경로는 기존 개인 루트 페이지와 동일.
  if (slot === "weapon") {
    const weaponFolder = WEAPON_FOLDERS[item.weaponType || weaponType] || (item.weaponType || weaponType).toLowerCase();
    return `/assets/equipitems_epicweapon/${weaponFolder}/${slug}.png`;
  }
  return `/assets/equipitems_epic/${slot}/${slug}.png`;
}
function portraitUrl(c: RouteCharacterOption | null) {
  return c?.portraitUrl || "/assets/characters/default.png";
}
function GameImage({ src, alt, className = "", eager = false }: {
  src: string | null | undefined; alt: string; className?: string; eager?: boolean;
}) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  return failed ? (
    <span className={`team-image-fallback ${className}`} title={alt}>?</span>
  ) : (
    <img src={src || undefined} alt={alt} className={className}
      loading={eager ? "eager" : "lazy"} decoding="async"
      onError={() => setFailed(true)} />
  );
}
function Material({ itemCode, quantity, small = false }: { itemCode: number; quantity?: number; small?: boolean }) {
  const meta = MATERIAL_CATALOG[itemCode];
  const title = meta?.name || `재료 #${itemCode}`;
  return (
    <ItemHoverTooltip itemCode={itemCode} className="team-material-hover">
    <span className={`team-material ${small ? "team-material-small" : ""}`} aria-label={`${title} (#${itemCode})`}>
      <GameImage src={meta ? `/assets/craftitems/${meta.slug}.png` : null} alt={title} className="team-material-image" />
      <span className="team-material-name">{title}</span>
      {quantity !== undefined && <b className="team-quantity">×{quantity}</b>}
    </span>
    </ItemHoverTooltip>
  );
}
function ItemPicker({ options, member, slot, onSelect, onClose }: {
  options: RouteEquipItemOption[];
  member: MemberDraft; slot: Slot;
  onSelect: (item: RouteEquipItemOption) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const list = options.filter((item) => (itemName(item) + " " + item.itemCode).toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="team-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="team-modal" role="dialog" aria-modal="true" aria-label="장비 선택">
        <div className="team-modal-header"><h3>영웅 장비 선택</h3><button className="team-plain-button" onClick={onClose}>닫기 ×</button></div>
        <input className="team-field" placeholder="아이템 이름 또는 코드 검색" value={search} onChange={e => setSearch(e.target.value)} autoFocus />
        <div className="team-item-grid">
          {list.map((item) => {
            return (
              <ItemHoverTooltip key={item.itemCode} itemCode={item.itemCode}>
              <button className="team-item-choice" onClick={() => { onSelect(item); onClose(); }}>
                <GameImage src={equipUrl(item, slot, member.weaponType)} alt={itemName(item)} className="team-equip-img" />
                <span>{itemName(item)}</span>
              </button>
              </ItemHoverTooltip>
            );
          })}
          {list.length === 0 && <p className="team-muted">선택 가능한 아이템이 없어.</p>}
        </div>
      </div>
    </div>
  );
}
function sourceName(p: TeamTransfer) { return p.source === "DELIVERY" ? "배달 후 전달" : "파밍 후 전달"; }
function toError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const response = error.response?.data;
    if (typeof response === "string") return response;
    if (response && typeof response.message === "string") return response.message;
    if (response && typeof response.error === "string") return response.error;
    return error.message;
  }
  return error instanceof Error ? error.message : "요청 처리 중 오류가 발생했어.";
}

function PickupGroup({ member }: { member: TeamMemberPlan }) {
  const start = member.pickups.filter(x => x.location === "START");
  const meeting = member.pickups.filter(x => x.location === "MEETING");
  const PickupList = ({ pickups }: { pickups: TeamPickup[] }) => (
    <div className="team-material-row">
      {pickups.length ? pickups.map(p => (
        <div key={`${p.itemCode}-${p.location}`} className="team-pickup">
          <Material itemCode={p.itemCode} quantity={p.quantity} small />
          {p.forOthersQuantity > 0 && <small>팀원용 {p.forOthersQuantity}</small>}
        </div>
      )) : <span className="team-muted">추가 파밍 없음</span>}
    </div>
  );
  return (
    <div className="team-pickup-columns">
      <div><strong>출발 지역에서 줍기</strong><PickupList pickups={start} /></div>
      <div><strong>합류 지역에서 줍기</strong><PickupList pickups={meeting} /></div>
    </div>
  );
}
function CandidateMetrics({ candidate }: { candidate: TeamCandidate }) {
  return <div className="team-metrics">
    <span className={candidate.totalDeliveryCount === 0 ? "team-no-delivery" : ""}>배달 <b>{candidate.totalDeliveryCount}회</b></span>
    <span><b>{candidate.estimatedDeliveryCredits}C</b> 예상</span>
    <span>팀원용 재료 <b>{candidate.totalExtraMaterialTypes}종</b></span>
    <span>전달 <b>{candidate.totalTransferActions}건</b></span>
  </div>;
}
function CandidateRoute({ candidate, characters, withPortraits }: {
  candidate: TeamCandidate; characters: RouteCharacterOption[]; withPortraits: boolean;
}) {
  return <div className={`team-route-grid ${withPortraits ? "" : "team-route-compact"}`}>
    {candidate.members.map((m) => {
      const c = characters.find(x => x.characterNum === m.characterNum);
      return <div className="team-route-member" key={m.playerNumber}>
        {withPortraits && <GameImage className="team-result-portrait" src={portraitUrl(c || null)} alt={c?.charKorName || `실험체 ${m.characterNum}`} />}
        <div className="team-route-member-info">
          <span className="team-muted">{m.playerNumber}P · {c?.charKorName || c?.charName || `#${m.characterNum}`}</span>
          <b>{m.route.map(x => x.regionName).join(" → ")}</b>
          {withPortraits && <small>팀원용 추가 재료 {m.extraMaterialTypeCount}/2종</small>}
        </div>
      </div>;
    })}
  </div>;
}
function TransferList({ transfers, compact = false }: { transfers: TeamTransfer[]; compact?: boolean }) {
  if (!transfers.length) return <p className="team-muted">팀원 간 재료 전달 없음</p>;
  return <div className={`team-actions ${compact ? "team-actions-compact" : ""}`}>
    {transfers.map((t, i) => (
      <div className="team-action" key={`${t.fromPlayer}-${t.toPlayer}-${t.itemCode}-${i}`}>
        <span className="team-action-label">{t.fromPlayer}P → {t.toPlayer}P</span>
        <Material itemCode={t.itemCode} quantity={t.quantity} small={compact} />
        {!compact && t.source === "DELIVERY" && <small>{sourceName(t)}</small>}
      </div>
    ))}
  </div>;
}
function DeliveryList({ deliveries, compact = false }: { deliveries: TeamDelivery[]; compact?: boolean }) {
  if (!deliveries.length) return <p className="team-muted">배달 없음 · 0크레딧</p>;
  return <div className={`team-actions ${compact ? "team-actions-compact" : ""}`}>
    {deliveries.map((d, i) => (
      <div className="team-action" key={`${d.orderedByPlayer}-${d.itemCode}-${i}`}>
        <span className="team-action-label">{d.orderedByPlayer}P 배달</span>
        <Material itemCode={d.itemCode} quantity={d.requiredQuantity} small={compact} />
        <small>{d.deliveryCount}회 · {d.deliveryCount * 10}C</small>
      </div>
    ))}
  </div>;
}
function CandidateCard({ candidate, rank, characters, detailed }: {
  candidate: TeamCandidate; rank: number; characters: RouteCharacterOption[]; detailed: boolean;
}) {
  const [showPickups, setShowPickups] = useState(false);
  return (
    <article className={`team-candidate ${detailed ? "team-candidate-featured" : "team-candidate-small"}`}>
      <div className="team-candidate-head">
        <div><span className="team-rank">{rank}위 추천</span><h3>{candidate.meetingRegion.regionName} 합류</h3></div>
        <span className={`team-delivery-badge ${candidate.totalDeliveryCount === 0 ? "team-delivery-zero" : ""}`}>
          {candidate.totalDeliveryCount ? `배달 ${candidate.totalDeliveryCount}회` : "노배달"}
        </span>
      </div>
      <CandidateRoute candidate={candidate} characters={characters} withPortraits={detailed} />
      <CandidateMetrics candidate={candidate} />
      <div className={`team-result-columns ${detailed ? "" : "team-result-compact"}`}>
        <div><h4>누가 누구에게 전달?</h4><TransferList transfers={candidate.transfers} compact={!detailed} /></div>
        <div><h4>누가 무엇을 배달?</h4><DeliveryList deliveries={candidate.deliveries} compact={!detailed} /></div>
      </div>
      <button className="team-detail-toggle" type="button" aria-expanded={showPickups} onClick={() => setShowPickups(s => !s)}>
        {showPickups ? "지역별 파밍 목록 접기 ▲" : "지역별 파밍 아이템 보기 ▼"}
      </button>
      {showPickups && <div className="team-pickup-detail">
        {candidate.members.map(m => (
          <section key={m.playerNumber}>
            <h4>{m.playerNumber}P · {m.route.map(x => x.regionName).join(" → ")} · 추가 재료 {m.extraMaterialTypeCount}/2종</h4>
            <PickupGroup member={m} />
          </section>
        ))}
      </div>}
    </article>
  );
}

export default function TeamRouteMakePage() {
  const [characters, setCharacters] = useState<RouteCharacterOption[]>([]);
  const [charactersLoading, setCharactersLoading] = useState(true);
  const [charactersError, setCharactersError] = useState<string | null>(null);
  const [regions, setRegions] = useState<TeamRegion[]>([]);
  const [regionsError, setRegionsError] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberDraft[]>([emptyMember(), emptyMember(), emptyMember()]);
  const [options, setOptions] = useState<(RouteItemOptionResponse | null)[]>([null, null, null]);
  const [optionsLoading, setOptionsLoading] = useState<boolean[]>([false, false, false]);
  const [optionsError, setOptionsError] = useState<(string | null)[]>([null, null, null]);
  const [characterPicker, setCharacterPicker] = useState<number | null>(null);
  const [itemPicker, setItemPicker] = useState<{ player: number; slot: Slot } | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [optimizationMode, setOptimizationMode] = useState<TeamOptimizationMode>("MIN_DELIVERY");
  const [destinationMode, setDestinationMode] = useState<"AUTO" | "FIXED">("AUTO");
  const [meetingRegionId, setMeetingRegionId] = useState<number | "">("");
  const [response, setResponse] = useState<TeamRouteMakeResponse | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const optionsCache = useRef(new Map<string, RouteItemOptionResponse>());
  const requestSequence = useRef(0);
  const [recentPresets, setRecentPresets] = useState(() => listRecentRoutePresets("TEAM"));
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchRouteCharacters().then(data => { if (active) setCharacters(data); })
      .catch(e => { if (active) setCharactersError(toError(e)); })
      .finally(() => { if (active) setCharactersLoading(false); });
    fetchTeamMeetingRegions().then(data => { if (active) setRegions(data); })
      .catch(() => { if (active) setRegionsError("합류 지역 목록을 조회하지 못했어. V3 보조 GET API 적용 여부를 확인해 줘."); });
    return () => { active = false; };
  }, []);

  const editMember = useCallback((index: number, change: Partial<MemberDraft>) => {
    requestSequence.current++;
    setRestoringId(null);
    setRequesting(false);
    setMembers(prev => prev.map((m, i) => i === index ? { ...m, ...change } : m));
    setResponse(null); setRequestError(null); setShowAll(false);
  }, []);

  const keys = members.map(m => m.characterNum && m.weaponType ? `${m.characterNum}|${m.weaponType}` : "");
  const memberKeys = keys.join(";");
  useEffect(() => {
    let active = true;
    keys.forEach((key, index) => {
      if (!key) {
        setOptions(prev => prev.map((o, i) => i === index ? null : o));
        setOptionsLoading(prev => prev.map((v, i) => i === index ? false : v));
        return;
      }
      const cached = optionsCache.current.get(key);
      if (cached) {
        setOptions(prev => prev.map((o, i) => i === index ? cached : o));
        setOptionsLoading(prev => prev.map((v, i) => i === index ? false : v));
        return;
      }
      const [charNum, weapon] = key.split("|");
      setOptions(prev => prev.map((o, i) => i === index ? null : o));
      setOptionsLoading(prev => prev.map((v, i) => i === index ? true : v));
      setOptionsError(prev => prev.map((v, i) => i === index ? null : v));
      fetchRouteItemOptions(Number(charNum), weapon).then(data => {
        optionsCache.current.set(key, data);
        if (active) setOptions(prev => prev.map((o, i) => i === index ? data : o));
      }).catch(e => { if (active) setOptionsError(prev => prev.map((v, i) => i === index ? toError(e) : v)); })
        .finally(() => { if (active) setOptionsLoading(prev => prev.map((v, i) => i === index ? false : v)); });
    });
    return () => { active = false; };
    // memberKeys encodes exactly the request's character+weapon for each player.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberKeys]);

  const selectedCodes = (m: MemberDraft) => SLOTS.map(s => m.selected[s.slot]?.itemCode).filter((v): v is number => typeof v === "number");
  const canSubmit = members.every(m => m.characterNum !== null && !!m.weaponType && selectedCodes(m).length === 5)
    && (destinationMode === "AUTO" || meetingRegionId !== "") && !requesting;
  const characterMap = useMemo(() => new Map(characters.map(c => [c.characterNum, c])), [characters]);
  const characterList = useMemo(() => searchAndSortCharacters(
    characters,
    pickerSearch,
    (c) => [c.charKorName || c.charName, c.charName, c.charCode, String(c.characterNum)],
  ), [characters, pickerSearch]);

  const handleRestorePreset = async (preset: RoutePreset) => {
    if (requesting || restoringId !== null || charactersLoading) return;
    setRequesting(true);
    setRestoringId(preset.id);
    setRequestError(null);
    setResponse(null);
    setShowAll(false);
    if (destinationMode === "FIXED" && (meetingRegionId === "" || !regions.some(r => r.regionId === meetingRegionId))) {
      setRequestError("먼저 유효한 합류 지역을 선택해 줘.");
      setRestoringId(null);
      setRequesting(false);
      return;
    }
    const seq = ++requestSequence.current;
    try {
      // 각 팀원의 현재 캐릭터·무기·슬롯 선택지를 조회하여 패치 후에도 유효한지 검증.
      const checked = await Promise.all(preset.players.map(async (player) => {
        validatePresetCharacter(player, characters);
        const key = `${player.characterNum}|${player.weaponType}`;
        const itemOptions = await fetchRouteItemOptions(player.characterNum, player.weaponType);
        const selection = resolvePresetPlayer(player, characters, itemOptions, null, "TEAM");
        return { key, itemOptions, selection, player };
      }));
      if (requestSequence.current !== seq) return;
      checked.forEach(({ key, itemOptions }) => optionsCache.current.set(key, itemOptions));
      setMembers(checked.map(({ player, selection }) => ({
        characterNum: player.characterNum,
        weaponType: player.weaponType,
        selected: selection.epic,
      })));
      setOptions(checked.map(x => x.itemOptions));
      setOptionsLoading([false, false, false]);
      setOptionsError([null, null, null]);
      setCharacterPicker(null);
      setItemPicker(null);
      setRecentPresets(saveRecentRoutePreset("TEAM", checked.map(({ player, selection }) => ({
        ...player, displayNames: {
          epic: presetNamesFromSelection(selection.epic), late: presetNamesFromSelection(selection.late),
        },
        displayImages: { epic: presetImagesFromSelection(selection.epic, player.weaponType),
          late: presetImagesFromSelection(selection.late, player.weaponType) },
      }))));

      const result = await makeTeamRoutes({
        optimizationMode,
        meetingRegionId: destinationMode === "FIXED" ? Number(meetingRegionId) : null,
        members: checked.map(({ player, selection }) => ({
          characterNum: player.characterNum,
          weaponType: player.weaponType,
          selectedItemCodes: selection.epicCodes,
        })),
      });
      if (requestSequence.current === seq) setResponse(result);
    } catch (error) {
      if (requestSequence.current === seq) setRequestError(`최근 검색 기록을 사용할 수 없어: ${toError(error)}`);
    } finally {
      if (requestSequence.current === seq) {
        setRestoringId(null);
        setRequesting(false);
      }
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    setRequesting(true); setRequestError(null); setShowAll(false); setResponse(null);
    const seq = ++requestSequence.current;
    const players: RoutePresetPlayer[] = members.map(m => ({
      characterNum: m.characterNum!, weaponType: m.weaponType,
      epic: presetGearFromSelection(m.selected), late: emptyPresetGear(),
      displayNames: { epic: presetNamesFromSelection(m.selected),
        late: { weapon: null, chest: null, head: null, arm: null, leg: null } },
      displayImages: { epic: presetImagesFromSelection(m.selected, m.weaponType), late: emptyPresetImages() },
    }));
    setRecentPresets(saveRecentRoutePreset("TEAM", players));
    try {
      const result = await makeTeamRoutes({
        optimizationMode, meetingRegionId: destinationMode === "FIXED" ? Number(meetingRegionId) : null,
        members: members.map(m => ({ characterNum: m.characterNum!, weaponType: m.weaponType, selectedItemCodes: selectedCodes(m) })),
      });
      if (requestSequence.current === seq) setResponse(result);
    } catch (e) { if (requestSequence.current === seq) setRequestError(toError(e)); }
    finally { if (requestSequence.current === seq) setRequesting(false); }
  };
  const clearResults = () => { requestSequence.current++; setResponse(null); setRequestError(null); setShowAll(false); setRequesting(false); setRestoringId(null); };
  return <div className="er-page team-page">
    <section className="er-hero team-hero">
      <span className="er-kicker">3 PLAYER TEAM ROUTE</span>
      <h1 className="er-title">3인 팀 <em>루트 제작</em></h1>
      <p className="er-subtitle">3명의 실험체와 영웅 장비 5부위씩 선택하면, 함께 합류해서 재료를 공유할 수 있는 2지역 루트를 추천해줍니다.</p>
    </section>

    <RecentRoutePresets mode="TEAM" presets={recentPresets} characters={characters}
      busyId={restoringId ?? (requesting ? "__searching__" : null)} onRestore={preset => { void handleRestorePreset(preset); }}
      onDelete={id => { setRecentPresets(removeRecentRoutePreset(id, "TEAM")); setRequestError(null); }} />

    <section className="team-section">
      <div className="team-section-title"><div><span className="team-step">01</span><h2>팀원과 보라템 선택</h2></div><p>무기군을 먼저 선택하면 해당 실험체의 영웅 아이템을 불러옵니다.</p></div>
      {charactersError && <p className="team-error">캐릭터 목록 조회 실패: {charactersError}</p>}
      <div className="team-editor-grid">
        {members.map((m, index) => {
          const c = m.characterNum == null ? null : characterMap.get(m.characterNum) || null;
          const opts = options[index];
          return <section key={index} className="team-player-editor">
            <div className="team-editor-head"><b>{index+1}P</b><span>{c?.charKorName || c?.charName || "실험체 미선택"}</span></div>
            <button className="team-character-select" type="button" onClick={() => { setCharacterPicker(index); setPickerSearch(""); }}>
              {c ? <GameImage className="team-select-portrait" src={portraitUrl(c)} alt={c.charKorName || c.charName} /> : <span className="team-select-portrait team-image-fallback">+</span>}
              <span><b>{c?.charKorName || c?.charName || "캐릭터 선택"}</b><small>{c ? "클릭해서 변경" : "실험체 목록 열기"}</small></span>
            </button>
            <label className="team-field-label" htmlFor={`team-weapon-${index}`}>무기군</label>
            <select id={`team-weapon-${index}`} className="team-field" value={m.weaponType}
              disabled={!c} onChange={(e) => editMember(index, { weaponType: e.target.value, selected: emptyGear() })}>
              <option value="">무기군 선택</option>
              {(c?.weaponTypes || []).map(w => <option value={w.weaponType} key={w.weaponType}>{w.weaponTypeKorName || weaponName(w.weaponType)}</option>)}
            </select>
            <div className="team-gear-title">영웅 장비 <span>{selectedCodes(m).length}/5</span></div>
            {optionsLoading[index] && <p className="team-muted">장비 목록 불러오는 중...</p>}
            {optionsError[index] && <p className="team-error">{optionsError[index]}</p>}
            <div className="team-gear-grid">
              {SLOTS.map(s => {
                const chosen = m.selected[s.slot];
                const optionsForSlot = (opts?.[s.optionKey] as RouteEquipItemOption[] | undefined) || [];
                const gearButton = <button type="button" className={`team-gear-slot ${chosen ? "selected" : ""}`}
                  disabled={!opts || !optionsForSlot.length} title={chosen ? undefined : `${s.label}: ${itemName(chosen)}`}
                  onClick={() => setItemPicker({ player: index, slot: s.slot })}>
                  {chosen ? <GameImage src={equipUrl(chosen, s.slot, m.weaponType)} className="team-equip-img" alt={itemName(chosen)} /> : <span className="team-empty-gear">+</span>}
                  <b>{s.label}</b><small>{chosen ? itemName(chosen) : "선택"}</small>
                </button>;
                return chosen ? <ItemHoverTooltip key={s.slot} itemCode={chosen.itemCode}>{gearButton}</ItemHoverTooltip>
                  : <span className="team-gear-empty-wrapper" key={s.slot}>{gearButton}</span>;
              })}
            </div>
          </section>;
        })}
      </div>
    </section>

    <section className="team-section">
      <div className="team-section-title"><div><span className="team-step">02</span><h2>추천 설정</h2></div><p>합류 지역과 팀 파밍 방식을 각각 선택해.</p></div>
      <div className="team-settings-grid">
        <div className="team-settings-panel">
          <h3>최종 합류 지역</h3>
          <label className="team-radio"><input type="radio" name="destination" checked={destinationMode === "AUTO"}
            onChange={() => { setDestinationMode("AUTO"); clearResults(); }} /><span><b>자동 추천</b><small>서버가 모든 합류 지역을 비교</small></span></label>
          <label className="team-radio"><input type="radio" name="destination" checked={destinationMode === "FIXED"}
            onChange={() => { setDestinationMode("FIXED"); clearResults(); }} /><span><b>도착 지역 직접 선택</b><small>고른 지역에서 만날 수 있는 루트만 추천</small></span></label>
          {destinationMode === "FIXED" && <div className="team-region-field"><label className="team-field-label" htmlFor="team-region">합류 지역</label>
            <select id="team-region" className="team-field" value={meetingRegionId} onChange={(e) => { setMeetingRegionId(e.target.value ? Number(e.target.value) : ""); clearResults(); }}>
              <option value="">지역 선택</option>
              {regions.map(r => <option key={r.regionId} value={r.regionId}>{r.regionName}</option>)}
            </select>{regionsError && <p className="team-error">{regionsError}</p>}</div>}
        </div>
        <div className="team-settings-panel">
          <h3>추천 기준</h3>
          <label className="team-radio"><input type="radio" name="mode" checked={optimizationMode === "MIN_DELIVERY"}
            onChange={() => { setOptimizationMode("MIN_DELIVERY"); clearResults(); }} /><span><b>배달 최소화</b><small>크레딧 소비가 적은 루트를 우선으로 추천합니다.</small></span></label>
          <label className="team-radio"><input type="radio" name="mode" checked={optimizationMode === "EASY_FARMING"}
            onChange={() => { setOptimizationMode("EASY_FARMING"); clearResults(); }} /><span><b>간편한 팀 파밍 우선</b><small>배달을 허용하고 추가 채집·교환 부담을 최소화합니다.</small></span></label>
        </div>
      </div>
      <div className="team-submit-row">
        <p>각자 최대 2지역 · 3인 같은 지역 합류 · 팀원용 추가 재료 인당 최대 2종류</p>
        <button className="team-primary-button" type="button" disabled={!canSubmit} onClick={submit}>{requesting ? "팀 루트 계산 중..." : "3인 팀 루트 추천받기 →"}</button>
      </div>
      {requestError && <p className="team-error" role="alert">{requestError}</p>}
    </section>

    {response && <section className="team-section team-results" aria-live="polite">
      <div className="team-section-title"><div><span className="team-step">03</span><h2>팀 루트 추천 결과</h2></div><p>검사 {response.totalExaminedCandidates.toLocaleString()}개 조합 · 추천 {response.candidates.length}개</p></div>
      <div className="team-result-banner"><b>{response.optimizationMode === "MIN_DELIVERY" ? "배달 최소화" : "간편 파밍 우선"}</b><span>{destinationMode === "AUTO" ? "합류 지역 자동 추천" : `${regions.find(x => x.regionId === meetingRegionId)?.regionName || "선택 지역"} 고정 합류`}</span></div>
      {!response.candidates.length ? <div className="team-empty-state">이 조건을 만족하는 후보가 없습니다. 다른 합류 지역 또는 추천 기준으로 다시 검색해주세요.</div> : <>
        <p className="team-results-heading">상위 3개 · 캐릭터와 전달/배달 상세</p>
        <div className="team-featured-results">
          {response.candidates.slice(0, 3).map((candidate, idx) => <CandidateCard key={`${idx}-${candidate.meetingRegion.regionId}`} candidate={candidate} rank={idx+1} characters={characters} detailed />)}
        </div>
        {response.candidates.length > 3 && <>
          <button className="team-show-all" type="button" onClick={() => setShowAll(s => !s)} aria-expanded={showAll}>
            {showAll ? "나머지 후보 접기 ▲" : `나머지 ${response.candidates.length-3}개 후보 전체 보기 ▼`}
          </button>
          {showAll && <>
            <p className="team-results-heading">4~{response.candidates.length}위 · 초상화 없이 재료 이미지 중심으로 표시</p>
            <div className="team-compact-results">{response.candidates.slice(3).map((candidate, idx) =>
              <CandidateCard key={`extra-${idx}-${candidate.meetingRegion.regionId}`} candidate={candidate} rank={idx+4} characters={characters} detailed={false} />)}</div>
          </>}
        </>}
      </>}
    </section>}

    {characterPicker !== null && <div className="team-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setCharacterPicker(null); }}>
      <div className="team-modal" role="dialog" aria-modal="true" aria-label={`${characterPicker+1}번 플레이어 캐릭터 선택`}>
        <div className="team-modal-header"><h3>{characterPicker+1}P · 실험체 선택</h3><button className="team-plain-button" onClick={() => setCharacterPicker(null)}>닫기 ×</button></div>
        <input className="team-field" autoFocus placeholder="이름·초성(ㅇㅁ)·코드 검색" value={pickerSearch} onChange={e => setPickerSearch(e.target.value)} />
        {charactersLoading ? <p>불러오는 중...</p> : <div className="team-character-grid">{characterList.length === 0 && <p className="team-muted">검색 결과가 없습니다.</p>}{characterList.map(c => <button key={c.characterNum} type="button" className="team-character-choice"
          onClick={() => { const idx = characterPicker; const weapon = c.weaponTypes?.[0]?.weaponType || "";
            editMember(idx, { characterNum: c.characterNum, weaponType: weapon, selected: emptyGear() }); setCharacterPicker(null); }}>
          <GameImage src={portraitUrl(c)} alt={c.charKorName || c.charName} className="team-character-choice-img" />
          <b>{c.charKorName || c.charName}</b></button>)}</div>}
      </div>
    </div>}
    {itemPicker && <ItemPicker key={`${itemPicker.player}-${itemPicker.slot}`}
      member={members[itemPicker.player]} slot={itemPicker.slot} options={((options[itemPicker.player]?.[SLOTS.find(x=>x.slot === itemPicker.slot)!.optionKey]) as RouteEquipItemOption[]) || []}
      onSelect={(item) => editMember(itemPicker.player, { selected: { ...members[itemPicker.player].selected, [itemPicker.slot]: item } })}
      onClose={() => setItemPicker(null)} />}
  </div>;
}
