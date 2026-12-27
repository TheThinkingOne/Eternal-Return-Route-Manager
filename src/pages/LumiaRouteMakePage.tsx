import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { searchAndSortCharacters } from "../utils/characterSearch";
import { filterLateGameItemOptions } from "../utils/lateGameItemFilter";
import ItemHoverTooltip from "../components/item/ItemHoverTooltip";
import RecentRoutePresets from "../components/route/RecentRoutePresets";
import {
  listRecentRoutePresets, removeRecentRoutePreset, saveRecentRoutePreset,
  type RoutePreset, type RoutePresetPlayer,
} from "../utils/routePresetStorage";
import { presetGearFromSelection, presetNamesFromSelection, resolvePresetPlayer, validatePresetCharacter } from "../utils/routePresetValidation";
import { presetImagesFromSelection } from "../utils/presetItemImages";
import { withinSoloRouteLimit } from "../utils/soloRouteScope";

import {

  fetchRouteCharacters,

  fetchRouteItemOptions,

  fetchLateGameItemOptions,

  makeRoutes,

  type RouteCandidate,

  type RouteCharacterOption,

  type RouteEquipItemOption,

  type RouteItemOptionResponse,

  type RouteMakeResponse,

  type RouteMaterialItemMap,

  type RouteWeaponTypeOption,

} from "../api/routeMakerApi";



type EquipSlotKey = "weapon" | "chest" | "head" | "arm" | "leg";



type RouteItemOptionKey =

  | "weaponOptions"

  | "chestOptions"

  | "headOptions"

  | "armOptions"

  | "legOptions";



type SelectedItems = Record<EquipSlotKey, RouteEquipItemOption | null>;



type SlotConfig = {

  key: EquipSlotKey;

  serverSlotKey: string;

  title: string;

  desc: string;

  optionKey: RouteItemOptionKey;

};



const SLOT_CONFIGS: SlotConfig[] = [

  {

    key: "weapon",

    serverSlotKey: "WEAPON",

    title: "무기",

    desc: "선택한 무기군의 영웅 무기",

    optionKey: "weaponOptions",

  },

  {

    key: "chest",

    serverSlotKey: "CHEST",

    title: "옷",

    desc: "영웅 등급 옷",

    optionKey: "chestOptions",

  },

  {

    key: "head",

    serverSlotKey: "HEAD",

    title: "머리",

    desc: "영웅 등급 머리",

    optionKey: "headOptions",

  },

  {

    key: "arm",

    serverSlotKey: "ARM",

    title: "팔",

    desc: "영웅 등급 팔",

    optionKey: "armOptions",

  },

  {

    key: "leg",

    serverSlotKey: "LEG",

    title: "다리",

    desc: "영웅 등급 다리",

    optionKey: "legOptions",

  },

];

const LATE_GAME_SLOT_DESCRIPTIONS: Record<EquipSlotKey, string> = {
  weapon: "선택한 무기군의 전설/초월 무기",
  chest: "전설/초월 등급 옷",
  head: "전설/초월 등급 머리",
  arm: "전설/초월 등급 팔",
  leg: "전설/초월 등급 다리",
};



const EMPTY_SELECTED_ITEMS: SelectedItems = {

  weapon: null,

  chest: null,

  head: null,

  arm: null,

  leg: null,

};



function getWeaponTypeValue(weaponType: RouteWeaponTypeOption): string {

  return weaponType.weaponType;

}



function getWeaponTypeLabel(weaponType: RouteWeaponTypeOption): string {

  return weaponType.weaponTypeKorName || toWeaponTypeKorName(weaponType.weaponType);

}



function getCharacterWeaponTypes(character: RouteCharacterOption): string[] {

  return (character.weaponTypes ?? []).map(getWeaponTypeValue);

}



function getCharacterWeaponLabels(character: RouteCharacterOption): string[] {

  return (character.weaponTypes ?? []).map(getWeaponTypeLabel);

}



function toWeaponTypeKorName(weaponType: string): string {

  const labelMap: Record<string, string> = {

    PISTOL: "권총",

    GLOVE: "글러브",

    GUITAR: "기타",

    ONE_HAND_SWORD: "단검",

    DAGGER: "단검",

    AXE: "도끼",

    ASSAULT_RIFLE: "돌격소총",

    RAPIER: "레이피어",

    HAMMER: "망치",

    BAT: "방망이",

    CROSSBOW: "석궁",

    DUAL_SWORDS: "쌍검",

    NUNCHAKU: "쌍절곤",

    ARCANA: "아르카나",

    DIRECT_FIRE: "암기",

    SHURIKEN: "암기",

    TWO_HANDED_SWORD: "양손검",

    TWO_HAND_SWORD: "양손검",

    SNIPER_RIFLE: "저격총",

    SPEAR: "창",

    WHIP: "채찍",

    CAMERA: "카메라",

    TONFA: "톤파",

    HIGH_ANGLE_FIRE: "투척",

    THROW: "투척",

    BOW: "활",

    VF_ARM: "VF 의수",

    VF_PROSTHETIC: "VF 의수",

  };



  return labelMap[weaponType] ?? weaponType;

}



function toItemSlug(item: RouteEquipItemOption): string {
  const source = item.itemNameEn || item.itemNameKor || String(item.itemCode);

  return source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}



function toWeaponFolderName(weaponType?: string): string {
  const folderMap: Record<string, string> = {
    ONE_HAND_SWORD: "dagger",
    DAGGER: "dagger",
    TWO_HAND_SWORD: "twohandedsword",
    TWO_HANDED_SWORD: "twohandedsword",
    DUAL_SWORDS: "dualsword",
    ASSAULT_RIFLE: "assultrifle",
    SNIPER_RIFLE: "sniperrifle",
    DIRECT_FIRE: "shuriken",
    SHURIKEN: "shuriken",
    HIGH_ANGLE_FIRE: "throw",
    THROW: "throw",
    VF_ARM: "vfprosthetic",
    VF_PROSTHETIC: "vfprosthetic",
    CROSSBOW: "crossbow",
  };

  if (!weaponType) {
    return "unknown";
  }

  return folderMap[weaponType] ?? weaponType.toLowerCase().replace(/_/g, "");
}



function toSlotFolderName(slot: EquipSlotKey): string {

  if (slot === "weapon") {

    return "weapon";

  }



  return slot;

}


// 초월 등급 추가
function toItemGradeFolderName(itemGrade?: string): string {
  const grade = (itemGrade || "EPIC").toUpperCase();

  if (grade === "LEGEND" || grade === "LEGENDARY") {
    return "legendary";
  }

  if (grade === "MYTHIC") {
    return "mythic";
  }

  if (
    grade === "TRANSCENDENT" ||
    grade === "TRANSCENDENCE" ||
    grade === "TRANSCEND"
  ) {
    return "transcendent";
  }

  return grade.toLowerCase();
}



function toItemGradeKorName(itemGrade?: string): string {
  const grade = (itemGrade || "").toUpperCase();

  if (grade === "EPIC") {
    return "영웅";
  }

  if (grade === "LEGEND" || grade === "LEGENDARY") {
    return "전설";
  }

  if (
    grade === "MYTHIC" ||
    grade === "TRANSCENDENT" ||
    grade === "TRANSCENDENCE" ||
    grade === "TRANSCEND"
  ) {
    return "초월";
  }

  return itemGrade || "등급 미상";
}



function toItemGradeClassName(itemGrade?: string): string {

  return toItemGradeFolderName(itemGrade).replace(/[^a-z0-9_-]/g, "");

}


// 백엔드에서 내려준 이미지 이름을 우선 사용하도록 변경
function toItemImageUrl(
  item: RouteEquipItemOption,
  slot: EquipSlotKey,
  selectedWeaponType: string | null,
): string {
  if (item.imageUrl) {
    return item.imageUrl;
  }

  const slug = item.slug && item.slug.trim().length > 0
    ? item.slug
    : toItemSlug(item);

  const gradeFolder = toItemGradeFolderName(item.itemGrade);

  if (slot === "weapon") {
    // 현재 assets 구조상 초월 무기는 무기군 하위 폴더 없이 equipitems_mythicweapon 바로 아래에 저장된다.
    if (gradeFolder === "mythic") {
      return `/assets/equipitems_mythicweapon/${slug}.png`;
    }

    const weaponFolder = toWeaponFolderName(item.weaponType || selectedWeaponType || undefined);
    return `/assets/equipitems_${gradeFolder}weapon/${weaponFolder}/${slug}.png`;
  }

  return `/assets/equipitems_${gradeFolder}/${toSlotFolderName(slot)}/${slug}.png`;
}



function toDeliveryLabel(candidate: RouteCandidate): string {

  if (candidate.completed) {

    return "노배달 완성";

  }



  if (candidate.deliveryType === "ONE_REGION_ONE_DELIVERY") {

    return "1루트 1배달";

  }



  if (candidate.deliveryType === "TWO_REGION_ONE_DELIVERY") {

    return "2루트 1배달";

  }



  return candidate.deliveryType || "배달 없음";

}



function formatItemName(item: RouteEquipItemOption | null): string {

  if (!item) {

    return "미선택";

  }



  return item.itemNameKor || item.itemNameEn || `아이템 ${item.itemCode}`;

}



function getVisibleSlotConfigs(itemOptions: RouteItemOptionResponse | null): SlotConfig[] {

  const requiredSlots = itemOptions?.requiredSlots;



  if (!requiredSlots || requiredSlots.length === 0) {

    return SLOT_CONFIGS;

  }



  const requiredSlotSet = new Set(requiredSlots);



  return SLOT_CONFIGS.filter((slot) => requiredSlotSet.has(slot.serverSlotKey));

}


function getVisibleLateGameSlotConfigs(itemOptions: RouteItemOptionResponse | null): SlotConfig[] {

  return getVisibleSlotConfigs(itemOptions).map((slot) => ({

    ...slot,

    desc: LATE_GAME_SLOT_DESCRIPTIONS[slot.key],

  }));

}



function buildSelectedItemCodes(

  selectedItems: SelectedItems,

  visibleSlotConfigs: SlotConfig[],

): number[] {

  return visibleSlotConfigs

    .map((slot) => selectedItems[slot.key]?.itemCode)

    .filter((code): code is number => typeof code === "number");

}



function getMaterialMeta(materialItems: RouteMaterialItemMap | undefined, itemCode: number) {

  return materialItems?.[String(itemCode)];

}



function getMaterialName(

  materialItems: RouteMaterialItemMap | undefined,

  itemCode: number,

): string {

  const meta = getMaterialMeta(materialItems, itemCode);



  return meta?.itemNameKor || meta?.itemNameEn || `#${itemCode}`;

}



function getMaterialImageUrl(

  materialItems: RouteMaterialItemMap | undefined,

  itemCode: number,

): string | null {

  const meta = getMaterialMeta(materialItems, itemCode);



  if (meta?.imageUrl) {

    return meta.imageUrl;

  }



  if (meta?.slug) {

    return `/assets/craftitems/${meta.slug}.png`;

  }



  return null;

}



type MaterialIconChipProps = {

  itemCode: number;

  count?: number;

  materialItems?: RouteMaterialItemMap;

  compact?: boolean;

  prefix?: string;

};



function MaterialIconChip({

  itemCode,

  count,

  materialItems,

  compact = false,

  prefix,

}: MaterialIconChipProps) {

  const name = getMaterialName(materialItems, itemCode);

  const imageUrl = getMaterialImageUrl(materialItems, itemCode);

  const title = prefix ? `${prefix}: ${name} (#${itemCode})` : `${name} (#${itemCode})`;



  return (

    <ItemHoverTooltip itemCode={itemCode} className="er-material-chip-hover">
    <span className={"er-material-icon-chip" + (compact ? " compact" : "")} aria-label={title}>

      {imageUrl ? (

        <img

          src={imageUrl}

          alt={name}

          loading="lazy"

          onError={(event) => {

            event.currentTarget.style.display = "none";

          }}

        />

      ) : (

        <span className="er-material-icon-fallback">#{itemCode}</span>

      )}



      {!compact && (

        <strong>

          {prefix ? `${prefix}: ` : ""}

          {name}

        </strong>

      )}



      {count !== undefined && <em>× {count}</em>}

    </span>
    </ItemHoverTooltip>

  );

}



function toErrorMessage(error: unknown, fallback: string): string {

  if (error instanceof Error) {

    return error.message;

  }



  return fallback;

}



export default function LumiaRouteMakePage() {

  const [characters, setCharacters] = useState<RouteCharacterOption[]>([]);

  const [charactersLoading, setCharactersLoading] = useState(true);

  const [charactersError, setCharactersError] = useState<string | null>(null);



  const [query, setQuery] = useState("");

  const [weaponFilter, setWeaponFilter] = useState("ALL");

  const [selectedCharacter, setSelectedCharacter] = useState<RouteCharacterOption | null>(null);

  const [selectedWeaponType, setSelectedWeaponType] = useState<string | null>(null);



  const [itemOptions, setItemOptions] = useState<RouteItemOptionResponse | null>(null);

  const [itemOptionsLoading, setItemOptionsLoading] = useState(false);

  const [itemOptionsError, setItemOptionsError] = useState<string | null>(null);

  const [selectedItems, setSelectedItems] = useState<SelectedItems>(EMPTY_SELECTED_ITEMS);

  const [itemSearch, setItemSearch] = useState("");



  const [lateGameItemOptions, setLateGameItemOptions] = useState<RouteItemOptionResponse | null>(null);
  const [lateGameItemOptionsLoading, setLateGameItemOptionsLoading] = useState(false);
  const [lateGameItemOptionsError, setLateGameItemOptionsError] = useState<string | null>(null);
  const [selectedLateGameItems, setSelectedLateGameItems] = useState<SelectedItems>(EMPTY_SELECTED_ITEMS);
  const [lateGameItemSearch, setLateGameItemSearch] = useState("");

  // 2026-12: 개인 루트 정책을 최대 2지역·1배달로 통일. 프리셋도 동일 기준.

  const [routeResponse, setRouteResponse] = useState<RouteMakeResponse | null>(null);

  const [routeLoading, setRouteLoading] = useState(false);

  const [routeError, setRouteError] = useState<string | null>(null);
  const [recentPresets, setRecentPresets] = useState(() => listRecentRoutePresets("SOLO"));
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [presetError, setPresetError] = useState<string | null>(null);
  const restoreSequence = useRef(0);
  const skipNextOptionEffect = useRef<string | null>(null);



  useEffect(() => {

    let mounted = true;



    fetchRouteCharacters()

      .then((list) => {

        if (!mounted) return;



        setCharacters(list);



        const firstCharacter = list[0] ?? null;

        setSelectedCharacter(firstCharacter);

        setSelectedWeaponType(firstCharacter?.weaponTypes?.[0]?.weaponType ?? null);

      })

      .catch((error) => {

        if (!mounted) return;

        setCharactersError(

          toErrorMessage(error, "루트 제작용 캐릭터 목록을 불러오지 못했습니다."),

        );

      })

      .finally(() => {

        if (!mounted) return;

        setCharactersLoading(false);

      });



    return () => {

      mounted = false;

    };

  }, []);



  useEffect(() => {
    const key = selectedCharacter && selectedWeaponType
      ? `${selectedCharacter.characterNum}|${selectedWeaponType}` : null;
    if (key !== null && skipNextOptionEffect.current === key) {
      skipNextOptionEffect.current = null;
      return;
    }

    setSelectedItems(EMPTY_SELECTED_ITEMS);

    setSelectedLateGameItems(EMPTY_SELECTED_ITEMS);

    setRouteResponse(null);

    setRouteError(null);



    if (!selectedCharacter || !selectedWeaponType) {

      setItemOptions(null);

      setLateGameItemOptions(null);

      return;

    }



    let mounted = true;

    setItemOptionsLoading(true);

    setLateGameItemOptionsLoading(true);

    setItemOptionsError(null);

    setLateGameItemOptionsError(null);



    fetchRouteItemOptions(selectedCharacter.characterNum, selectedWeaponType)

      .then((options) => {

        if (!mounted) return;

        setItemOptions(options);

      })

      .catch((error) => {

        if (!mounted) return;

        setItemOptionsError(toErrorMessage(error, "장비 후보 목록을 불러오지 못했습니다."));

      })

      .finally(() => {

        if (!mounted) return;

        setItemOptionsLoading(false);

      });



    fetchLateGameItemOptions(selectedCharacter.characterNum, selectedWeaponType)

      .then((options) => {

        if (!mounted) return;

        setLateGameItemOptions(filterLateGameItemOptions(options));

      })

      .catch((error) => {

        if (!mounted) return;

        setLateGameItemOptionsError(

          toErrorMessage(error, "후반 장비 후보 목록을 불러오지 못했습니다."),

        );

      })

      .finally(() => {

        if (!mounted) return;

        setLateGameItemOptionsLoading(false);

      });



    return () => {

      mounted = false;

    };

  }, [selectedCharacter, selectedWeaponType]);



  const weaponOptions = useMemo(() => {

    const optionMap = new Map<string, string>();



    characters.forEach((character) => {

      (character.weaponTypes ?? []).forEach((weaponType) => {

        optionMap.set(getWeaponTypeValue(weaponType), getWeaponTypeLabel(weaponType));

      });

    });



    return Array.from(optionMap.entries()).sort((a, b) => a[1].localeCompare(b[1], "ko"));

  }, [characters]);



  const filteredCharacters = useMemo(() => {

    const searched = searchAndSortCharacters(characters, query, (character) => [
      character.charKorName || character.charName,
      character.charName,
      character.charCode,
      String(character.characterNum),
    ]);

    return searched.filter((character) =>
      weaponFilter === "ALL" || getCharacterWeaponTypes(character).includes(weaponFilter),
    );

  }, [characters, query, weaponFilter]);



  const visibleSlotConfigs = useMemo(() => getVisibleSlotConfigs(itemOptions), [itemOptions]);



  const visibleLateGameSlotConfigs = useMemo(

    () => getVisibleLateGameSlotConfigs(lateGameItemOptions),

    [lateGameItemOptions],

  );



  const selectedItemCodes = useMemo(

    () => buildSelectedItemCodes(selectedItems, visibleSlotConfigs),

    [selectedItems, visibleSlotConfigs],

  );



  const selectedLateGameItemCodes = useMemo(

    () => buildSelectedItemCodes(selectedLateGameItems, visibleLateGameSlotConfigs),

    [selectedLateGameItems, visibleLateGameSlotConfigs],

  );



  const allRequiredItemsSelected =

    visibleSlotConfigs.length > 0 && selectedItemCodes.length === visibleSlotConfigs.length;



  const selectedName = selectedCharacter

    ? selectedCharacter.charKorName || selectedCharacter.charName

    : "선택 없음";



  const selectedWeaponLabels = selectedCharacter ? getCharacterWeaponLabels(selectedCharacter) : [];



  const selectedWeaponLabel = selectedWeaponType

    ? toWeaponTypeKorName(selectedWeaponType)

    : "무기군 미선택";



  const handleSelectCharacter = (character: RouteCharacterOption) => {
    restoreSequence.current++;
    setRestoringId(null);
    setPresetError(null);
    setRouteLoading(false);

    const firstWeaponType = getCharacterWeaponTypes(character)[0] ?? null;



    setSelectedCharacter(character);

    setSelectedWeaponType(firstWeaponType);

  };



  const handleSelectItem = (slot: EquipSlotKey, item: RouteEquipItemOption) => {
    restoreSequence.current++;
    setRestoringId(null);
    setPresetError(null);
    setRouteLoading(false);

    setSelectedItems((prev) => ({

      ...prev,

      [slot]: item,

    }));

    setRouteResponse(null);

    setRouteError(null);

  };


  const handleSelectLateGameItem = (slot: EquipSlotKey, item: RouteEquipItemOption) => {
    restoreSequence.current++;
    setRestoringId(null);
    setPresetError(null);
    setRouteLoading(false);

    setSelectedLateGameItems((prev) => ({

      ...prev,

      [slot]: item,

    }));

    setRouteResponse(null);

    setRouteError(null);

  };



  /** 저장된 세팅의 번호를 현재 API 후보와 대조한 뒤, 복원과 루트 검색을 한 번에 수행 */
  const handleRestorePreset = async (preset: RoutePreset) => {
    if (restoringId !== null || routeLoading || charactersLoading) return;
    const sequence = ++restoreSequence.current;
    setRestoringId(preset.id);
    setPresetError(null);
    setRouteError(null);
    setRouteResponse(null);
    try {
      const player = preset.players[0];
      validatePresetCharacter(player, characters);
      const [nextOptions, nextLateRaw] = await Promise.all([
        fetchRouteItemOptions(player.characterNum, player.weaponType),
        fetchLateGameItemOptions(player.characterNum, player.weaponType),
      ]);
      if (restoreSequence.current !== sequence) return;
      const nextLate = filterLateGameItemOptions(nextLateRaw);
      const resolved = resolvePresetPlayer(player, characters, nextOptions, nextLate, "SOLO");
      if (restoreSequence.current !== sequence) return;

      const key = `${player.characterNum}|${player.weaponType}`;
      if (selectedCharacter?.characterNum !== player.characterNum || selectedWeaponType !== player.weaponType) {
        skipNextOptionEffect.current = key;
      }
      setSelectedCharacter(resolved.character);
      setSelectedWeaponType(player.weaponType);
      setItemOptions(nextOptions);
      setLateGameItemOptions(nextLate);
      setItemOptionsError(null);
      setLateGameItemOptionsError(null);
      setItemOptionsLoading(false);
      setLateGameItemOptionsLoading(false);
      setSelectedItems(resolved.epic);
      setSelectedLateGameItems(resolved.late);
      setQuery("");
      setWeaponFilter("ALL");
      setRecentPresets(saveRecentRoutePreset("SOLO", [{
        ...player, displayNames: {
          epic: presetNamesFromSelection(resolved.epic),
          late: presetNamesFromSelection(resolved.late),
        },
        displayImages: { epic: presetImagesFromSelection(resolved.epic, player.weaponType),
          late: presetImagesFromSelection(resolved.late, player.weaponType) },
      }]));

      setRouteLoading(true);
      const result = await makeRoutes({
        characterNum: player.characterNum,
        weaponType: player.weaponType,
        selectedItemCodes: resolved.epicCodes,
        selectedLateGameItemCodes: resolved.lateCodes,
        onlyTwoRegionOneDeliveryOrLess: true,
      });
      if (restoreSequence.current === sequence) setRouteResponse(withinSoloRouteLimit(result));
    } catch (error) {
      if (restoreSequence.current === sequence) {
        setPresetError(toErrorMessage(error, "기록을 검증하거나 다시 검색하지 못했어."));
      }
    } finally {
      if (restoreSequence.current === sequence) {
        setRestoringId(null);
        setRouteLoading(false);
      }
    }
  };

  const handleMakeRoutes = async () => {

    if (!selectedCharacter || !selectedWeaponType || !allRequiredItemsSelected) {

      return;

    }



    const sequence = ++restoreSequence.current;
    setPresetError(null);
    setRouteLoading(true);
    setRouteError(null);
    const player: RoutePresetPlayer = {
      characterNum: selectedCharacter.characterNum,
      weaponType: selectedWeaponType,
      epic: presetGearFromSelection(selectedItems),
      late: presetGearFromSelection(selectedLateGameItems),
      displayNames: {
        epic: presetNamesFromSelection(selectedItems),
        late: presetNamesFromSelection(selectedLateGameItems),
      },
      displayImages: { epic: presetImagesFromSelection(selectedItems, selectedWeaponType),
        late: presetImagesFromSelection(selectedLateGameItems, selectedWeaponType) },
    };
    setRecentPresets(saveRecentRoutePreset("SOLO", [player]));
    try {
      const response = await makeRoutes({

        characterNum: selectedCharacter.characterNum,

        weaponType: selectedWeaponType,

        selectedItemCodes,

        onlyTwoRegionOneDeliveryOrLess: true,

        selectedLateGameItemCodes,

      });



      if (restoreSequence.current === sequence) setRouteResponse(withinSoloRouteLimit(response));

    } catch (error) {

      if (restoreSequence.current === sequence) setRouteError(toErrorMessage(error, "루트 제작 요청에 실패했습니다."));

    } finally {

      if (restoreSequence.current === sequence) setRouteLoading(false);

    }

  };



  return (

    <div className="er-page">

      <section className="er-hero">

        <span className="er-kicker">LUMIA ROUTE MAKER</span>

        <h1 className="er-title">

          실험체와 아이템을 고르고 <em>2지역·1배달 이내 루트</em>를 계산합니다

        </h1>

        <p className="er-subtitle">

          실제 인게임 내의 루트 제작과 동일한 알고리즘으로 진행할 수 있습니다.

          인게임 패치 내역에 따라 루트 제작 정보가 달라질 수 있습니다.

        </p>

      </section>

      <RecentRoutePresets mode="SOLO" presets={recentPresets} characters={characters}
        busyId={restoringId ?? (routeLoading ? "__searching__" : null)} onRestore={preset => { void handleRestorePreset(preset); }}
        onDelete={id => { setRecentPresets(removeRecentRoutePreset(id, "SOLO")); setPresetError(null); }} />
      {presetError && <div className="er-error er-mt-16" role="alert">최근 검색 기록: {presetError}</div>}

      <div className="er-root-steps">

        <span className="er-root-step-pill active">01 실험체 선택</span>

        <span className={"er-root-step-pill" + (selectedCharacter ? " active" : "")}>

          02 영웅 장비 선택

        </span>

        <span className={"er-root-step-pill" + (lateGameItemOptions ? " active" : "")}>

          03 후반 장비 선택

        </span>

        <span className={"er-root-step-pill" + (routeResponse ? " active" : "")}>

          04 루트 결과

        </span>

      </div>



      <div className="er-layout-two er-root-maker-grid">

        <main>

          <section className="er-root-block">

            <div className="er-section-head">

              <div>

                <h2 className="er-section-title">실험체 선택</h2>

                <p className="er-section-desc">

                  총 {characters.length}명 중 {filteredCharacters.length}명 표시

                </p>

              </div>

              {/* <span className="er-status-pill">GET /api/root-maker/characters</span> */}

            </div>



            <div className="er-toolbar">

              <input

                className="er-search"

                type="search"

                placeholder="이름·초성(ㅇㅁ)·코드 검색..."

                value={query}

                onChange={(event) => setQuery(event.target.value)}

              />

              <div className="er-chip-row">

                <button

                  className={"er-chip" + (weaponFilter === "ALL" ? " active" : "")}

                  onClick={() => setWeaponFilter("ALL")}

                >

                  전체

                </button>

                {weaponOptions.map(([weaponType, label]) => (

                  <button

                    key={weaponType}

                    className={"er-chip" + (weaponFilter === weaponType ? " active" : "")}

                    onClick={() => setWeaponFilter(weaponType)}

                  >

                    {label}

                  </button>

                ))}

              </div>

            </div>



            {charactersLoading && <div className="er-loading">실험체를 불러오는 중...</div>}

            {charactersError && <div className="er-error">{charactersError}</div>}

            {!charactersLoading && !charactersError && filteredCharacters.length === 0 && (

              <div className="er-empty">조건에 맞는 실험체가 없습니다.</div>

            )}

            {!charactersLoading && !charactersError && filteredCharacters.length > 0 && (

              <div className="er-character-grid">

                {filteredCharacters.map((character) => {

                  const name = character.charKorName || character.charName;



                  return (

                    <button

                      key={character.characterNum}

                      className={

                        "er-character-card" +

                        (selectedCharacter?.characterNum === character.characterNum

                          ? " active"

                          : "")

                      }

                      onClick={() => handleSelectCharacter(character)}

                      title={`${name} (${character.charCode})`}

                    >

                      <span className="er-character-card-code">#{character.characterNum}</span>

                      <img

                        src={character.portraitUrl || "/assets/characters/default.png"}

                        alt={name}

                        loading="lazy"

                        onError={(event) => {

                          event.currentTarget.src = "/assets/characters/default.png";

                        }}

                      />

                      <div className="er-character-card-name">{name}</div>

                    </button>

                  );

                })}

              </div>

            )}

          </section>



          <section className="er-root-block">

            <div className="er-section-head">

              <div>

                <h2 className="er-section-title">영웅 장비 선택</h2>

                <p className="er-section-desc">

                  캐릭터 특수 규칙에 따라 필요한 장비 슬롯만 선택하면 루트 제작 버튼이

                  활성화됩니다.

                </p>

              </div>

              {/* <span className="er-status-pill">GET /api/root-maker/item-options</span> */}

            </div>



            <div className="er-toolbar">

              <input

                className="er-search"

                type="search"

                placeholder="아이템 이름 검색..."

                value={itemSearch}

                onChange={(event) => setItemSearch(event.target.value)}

              />

            </div>



            {!selectedCharacter || !selectedWeaponType ? (

              <div className="er-empty">실험체와 무기군을 먼저 선택해주세요.</div>

            ) : itemOptionsLoading ? (

              <div className="er-loading">장비 후보를 불러오는 중...</div>

            ) : itemOptionsError ? (

              <div className="er-error">{itemOptionsError}</div>

            ) : itemOptions ? (

              <div className="er-slot-stack">

                {itemOptions.specialRuleNotice && (

                  <div className="er-info-notice">{itemOptions.specialRuleNotice}</div>

                )}



                {visibleSlotConfigs.map((slot) => (

                  <ItemSlotPicker

                    key={slot.key}

                    slot={slot}

                    options={itemOptions[slot.optionKey]}

                    selectedItem={selectedItems[slot.key]}

                    selectedWeaponType={selectedWeaponType}

                    searchText={itemSearch}

                    onSelect={(item) => handleSelectItem(slot.key, item)}

                  />

                ))}

              </div>

            ) : (

              <div className="er-empty">장비 후보 데이터가 없습니다.</div>

            )}

          </section>



          <section className="er-root-block er-late-game-option-section">

            <div className="er-section-head">

              <div>

                <h2 className="er-section-title">후반 전설/초월 장비 선택</h2>

                <p className="er-section-desc">

                  후반 목표 장비를 선택하면, 루트 후보마다 미리 챙길 수 있는 일반 재료와

                  따로 챙겨야 하는 재료를 계산합니다. 선택하지 않으면 초반 루트만 계산합니다.

                </p>

              </div>

              {/* <span className="er-status-pill">GET /api/root-maker/late-game-item-options</span> */}

            </div>



            <div className="er-toolbar">

              <input

                className="er-search"

                type="search"

                placeholder="후반 아이템 이름 검색..."

                value={lateGameItemSearch}

                onChange={(event) => setLateGameItemSearch(event.target.value)}

              />

            </div>



            {!selectedCharacter || !selectedWeaponType ? (

              <div className="er-empty">실험체와 무기군을 먼저 선택해주세요.</div>

            ) : lateGameItemOptionsLoading ? (

              <div className="er-loading">후반 장비 후보를 불러오는 중...</div>

            ) : lateGameItemOptionsError ? (

              <div className="er-error">{lateGameItemOptionsError}</div>

            ) : lateGameItemOptions ? (

              <div className="er-slot-stack er-late-game-slot-stack">

                {lateGameItemOptions.specialRuleNotice && (

                  <div className="er-info-notice">{lateGameItemOptions.specialRuleNotice}</div>

                )}



                {visibleLateGameSlotConfigs.map((slot) => (

                  <ItemSlotPicker

                    key={slot.key}

                    slot={slot}

                    options={lateGameItemOptions[slot.optionKey]}

                    selectedItem={selectedLateGameItems[slot.key]}

                    selectedWeaponType={selectedWeaponType}

                    searchText={lateGameItemSearch}

                    onSelect={(item) => handleSelectLateGameItem(slot.key, item)}

                  />

                ))}



                <div className="er-late-game-help">

                  현재 후반 장비 {selectedLateGameItemCodes.length}/{visibleLateGameSlotConfigs.length}개 선택됨.

                  {selectedLateGameItemCodes.length === 0

                    ? " 후반 장비를 선택하지 않으면 후반 재료 분석 없이 초반 루트만 계산합니다."

                    : " 선택한 후반 장비 기준으로 필요 재료를 같이 계산합니다."}

                </div>

              </div>

            ) : (

              <div className="er-empty">후반 장비 후보 데이터가 없습니다.</div>

            )}

          </section>



          <section className="er-root-block">

            <div className="er-section-head">

              <div>

                <h2 className="er-section-title">루트 결과</h2>

                <p className="er-section-desc">

                  1지역 노배달 → 1지역 1배달 → 2지역 노배달 → 2지역 1배달 순으로 추천합니다.

                </p>

              </div>

            </div>



            <p className="er-section-desc">현재 개인 루트 추천은 최대 2지역·원격배달 1회로 제한됩니다.</p>

            <button

              className="er-button er-mt-16"

              disabled={!allRequiredItemsSelected || routeLoading}

              onClick={handleMakeRoutes}

            >

              {routeLoading ? "루트 계산 중..." : "루트 제작하기"}

            </button>



            {!allRequiredItemsSelected && (

              <div className="er-empty er-mt-16">

                아직 필수 장비가 모두 선택되지 않았습니다. 현재 {selectedItemCodes.length}/

                {visibleSlotConfigs.length}개 선택됨.

              </div>

            )}



            {routeError && <div className="er-error er-mt-16">{routeError}</div>}



            {routeResponse && <RouteResultView response={routeResponse} />}

          </section>

        </main>



        <aside className="er-panel">

          <h3 className="er-panel-title">선택 요약</h3>

          {selectedCharacter ? (

            <div className="er-selected-portrait">

              <img

                src={selectedCharacter.portraitUrl || "/assets/characters/default.png"}

                alt={selectedName}

                onError={(event) => {

                  event.currentTarget.src = "/assets/characters/default.png";

                }}

              />

              <div className="er-selected-body">

                <div className="er-selected-name">{selectedName}</div>

                <div className="er-selected-meta">

                  #{selectedCharacter.characterNum}{"번째 출시 캐릭터"}

                </div>

              </div>

            </div>

          ) : (

            <div className="er-empty">아직 선택된 실험체가 없습니다.</div>

          )}



          <div className="er-section-head er-mt-16">

            <div>

              <h4 className="er-panel-title">무기군</h4>

              <p className="er-section-desc">현재 선택: {selectedWeaponLabel}</p>

            </div>

          </div>



          <div className="er-chip-row">

            {selectedCharacter && selectedWeaponLabels.length > 0 ? (

              getCharacterWeaponTypes(selectedCharacter).map((weaponType, index) => (

                <button

                  key={weaponType}

                  className={"er-chip" + (selectedWeaponType === weaponType ? " active" : "")}

                  onClick={() => {
                    restoreSequence.current++;
                    setRestoringId(null);
                    setPresetError(null);
                    setRouteLoading(false);
                    setSelectedWeaponType(weaponType);
                  }}

                >

                  {selectedWeaponLabels[index] ?? toWeaponTypeKorName(weaponType)}

                </button>

              ))

            ) : (

              <span className="er-muted">등록된 무기군이 없습니다.</span>

            )}

          </div>



          {itemOptions?.specialRuleNotice && (

            <div className="er-info-notice er-mt-16">{itemOptions.specialRuleNotice}</div>

          )}



          <div className="er-summary-list er-mt-24">

            {visibleSlotConfigs.map((slot) => (

              <div className="er-summary-row" key={slot.key}>

                <span>{slot.title}</span>

                {selectedItems[slot.key] ?
                  <ItemHoverTooltip itemCode={selectedItems[slot.key]!.itemCode}>
                    <strong>{formatItemName(selectedItems[slot.key])}</strong>
                  </ItemHoverTooltip> : <strong>{formatItemName(null)}</strong>}

              </div>

            ))}

          </div>


          <div className="er-summary-list er-mt-24 er-late-summary-list">

            <div className="er-summary-group-title">후반 목표 장비</div>

            {visibleLateGameSlotConfigs.map((slot) => (

              <div className="er-summary-row" key={slot.key}>

                <span>{slot.title}</span>

                {selectedLateGameItems[slot.key] ?
                  <ItemHoverTooltip itemCode={selectedLateGameItems[slot.key]!.itemCode}>
                    <strong>{formatItemName(selectedLateGameItems[slot.key])}</strong>
                  </ItemHoverTooltip> : <strong>{formatItemName(null)}</strong>}

              </div>

            ))}

          </div>



          {routeResponse && (

            <div className="er-mini-result er-mt-24">

              <span>후보 수</span>

              <strong>{routeResponse.candidates.length}개</strong>

            </div>

          )}

        </aside>

      </div>

    </div>

  );

}



type ItemSlotPickerProps = {

  slot: SlotConfig;

  options: RouteEquipItemOption[];

  selectedItem: RouteEquipItemOption | null;

  selectedWeaponType: string | null;

  searchText: string;

  onSelect: (item: RouteEquipItemOption) => void;

};



function ItemSlotPicker({

  slot,

  options,

  selectedItem,

  selectedWeaponType,

  searchText,

  onSelect,

}: ItemSlotPickerProps) {

  const keyword = searchText.trim().toLowerCase();



  const filteredOptions = options.filter((item) => {

    if (!keyword) {

      return true;

    }



    return [item.itemNameKor, item.itemNameEn, String(item.itemCode)]

      .filter(Boolean)

      .join(" ")

      .toLowerCase()

      .includes(keyword);

  });



  return (

    <div className="er-slot-block">

      <div className="er-slot-title-row">

        <div>

          <h3>{slot.title}</h3>

          <p>{slot.desc}</p>

        </div>

        <span className="er-status-pill">{filteredOptions.length}개</span>

      </div>



      {filteredOptions.length === 0 ? (

        <div className="er-empty">조건에 맞는 장비 후보가 없습니다.</div>

      ) : (

        <div className="er-item-grid">

          {filteredOptions.map((item) => {

            const selected = selectedItem?.itemCode === item.itemCode;

            const name = item.itemNameKor || item.itemNameEn || `아이템 ${item.itemCode}`;
            const englishName = item.itemNameEn || "";
            const gradeClassName = toItemGradeClassName(item.itemGrade);



            return (

              <ItemHoverTooltip key={item.itemCode} itemCode={item.itemCode}>
              <button

                className={"er-item-card grade-" + gradeClassName + (selected ? " active" : "")}

                onClick={() => onSelect(item)}

                aria-label={`${name} (${item.itemCode}) 상세 보기`}

              >

                <div className="er-item-thumb">

                  <img

                    src={toItemImageUrl(item, slot.key, selectedWeaponType)}

                    alt={name}

                    loading="lazy"

                    onError={(event) => {

                      event.currentTarget.style.display = "none";

                    }}

                  />

                </div>

                <div className="er-item-body">
                  <strong>{name}</strong>

                      <div className="er-item-card-meta">
                        {englishName && <span className="er-item-name-en">{englishName}</span>}
                        <span className={"er-item-grade-badge grade-" + gradeClassName}>
                        {toItemGradeKorName(item.itemGrade)}
                        </span>
                      </div>
                </div>

              </button>
              </ItemHoverTooltip>

            );

          })}

        </div>

      )}

    </div>

  );

}



type RouteResultViewProps = {

  response: RouteMakeResponse;

};



function RouteResultView({ response }: RouteResultViewProps) {

  const requiredEntries = Object.entries(response.requiredMaterialCounts ?? {});
  const lateGameNormalEntries = Object.entries(response.lateGameNormalMaterialCounts ?? {});
  const lateGameSpecialEntries = Object.entries(response.lateGameSpecialMaterialCounts ?? {});
  const hasLateGameMaterialSummary =
    lateGameNormalEntries.length > 0 || lateGameSpecialEntries.length > 0;



  return (

    <div className="er-route-result er-mt-24">

      <div className="er-result-grid">

        <div className="er-result-card">

          <span>필요 원재료</span>

          <strong>{requiredEntries.length}종</strong>

        </div>

        <div className="er-result-card">

          <span>루트 후보</span>

          <strong>{response.candidates.length}개</strong>

        </div>

        <div className="er-result-card">

          <span>후반 일반 재료</span>

          <strong>{lateGameNormalEntries.length}종</strong>

        </div>

        <div className="er-result-card">

          <span>후반 특수 재료</span>

          <strong>{lateGameSpecialEntries.length}종</strong>

        </div>

      </div>



      {requiredEntries.length > 0 && (

        <div className="er-material-panel er-mt-16">

          <h3>필요 재료 수량</h3>

          <div className="er-material-chip-row">

            {requiredEntries.map(([code, count]) => {

              const itemCode = Number(code);



              return (

                <MaterialIconChip

                  key={code}

                  itemCode={itemCode}

                  count={Number(count)}

                  materialItems={response.materialItems}

                />

              );

            })}

          </div>

        </div>

      )}

      {hasLateGameMaterialSummary && (
        <div className="er-material-panel er-mt-16">
          <h3>후반 아이템 전체 필요 재료</h3>
          <div className="er-late-material-section">
            <div className="er-late-material-title">일반 재료</div>
            <MaterialCountChipList
              materialCounts={response.lateGameNormalMaterialCounts}
              materialItems={response.materialItems}
              emptyText="필요한 후반 일반 재료가 없어요."
            />
          </div>
          <div className="er-late-material-section">
            <div className="er-late-material-title">특수 재료</div>
            <MaterialCountChipList
              materialCounts={response.lateGameSpecialMaterialCounts}
              materialItems={response.materialItems}
              emptyText="필요한 후반 특수 재료가 없어요."
            />
          </div>
        </div>
      )}



      {response.candidates.length === 0 ? (

        <div className="er-empty er-mt-16">

          2지역·1배달 이내에서 가능한 루트가 없습니다. 장비 조합을 바꿔서 다시 시도해보세요.

        </div>

      ) : (

        <div className="er-candidate-list er-mt-16">

          {response.candidates.map((candidate, index) => (

            <RouteCandidateCard

              key={`${candidate.routeSteps.map((step) => step.areaCode).join("-")}-${index}`}

              candidate={candidate}

              index={index}

              materialItems={response.materialItems}

            />

          ))}

        </div>

      )}

    </div>

  );

}



type RouteCandidateCardProps = {

  candidate: RouteCandidate;

  index: number;

  materialItems?: RouteMaterialItemMap;

};



function RouteCandidateCard({ candidate, index, materialItems }: RouteCandidateCardProps) {

  const lastRegion = candidate.lastRegionExtraInfo;

  const huntingCredit = lastRegion?.day1MorningHuntingCredit;
  const hasLateGameMaterialInfo =
    hasMaterialCounts(candidate.farmableLateGameMaterialCounts) ||
    hasMaterialCounts(candidate.remainingLateGameNormalMaterialCounts) ||
    hasMaterialCounts(candidate.lateGameSpecialMaterialCounts);



  return (

    <article className="er-route-card">

      <div className="er-route-card-head">

        <div>

          <span className="er-kicker">ROUTE #{index + 1}</span>

          <h3>{candidate.routeSteps.map((step) => step.regionName).join(" → ")}</h3>

        </div>

        <span className={"er-route-badge" + (candidate.completed ? " complete" : " delivery")}>

          {toDeliveryLabel(candidate)}

        </span>

      </div>



      <div className="er-route-path">

        {candidate.routeSteps.map((step) => (

          <div className="er-route-node" key={`${step.stepOrder}-${step.regionId}`}>

            <span>{step.stepOrder}</span>

            <strong>{step.regionName}</strong>

            <em>{step.hasHyperLoop ? "하이퍼루프" : "일반 이동"}</em>

            {step.matchedItemCodes.length > 0 && (

              <div className="er-route-materials">

                {step.matchedItemCodes.map((code) => (

                  <MaterialIconChip

                    key={code}

                    itemCode={code}

                    materialItems={materialItems}

                    compact

                  />

                ))}

              </div>

            )}

          </div>

        ))}

      </div>



      {candidate.canReduceRouteDelivery && candidate.deliveryItemCode && (

        <div className="er-delivery-box">

          <strong>배달 추천</strong>

          <MaterialIconChip

            itemCode={candidate.deliveryItemCode}

            count={candidate.deliveryItemQuantity ?? 1}

            materialItems={materialItems}

          />

        </div>

      )}



      <div className="er-extra-grid">

        <InfoBlock title="도착 지역 채집">

          {lastRegion?.foodSources && lastRegion.foodSources.length > 0 ? (

            lastRegion.foodSources.map((source) => (

              <div className="er-extra-line" key={source.sourceType}>

                <strong>{source.sourceTypeKorName}</strong>

                <span>

                  {source.obtainableItems

                    .map((item) => item.itemNameKor || item.itemNameEn || item.itemCode)

                    .join(", ")}

                </span>

              </div>

            ))

          ) : (

            <span className="er-muted">표시할 채집 정보 없음</span>

          )}

        </InfoBlock>



        <InfoBlock title="사냥 가능한 1일차 아침 야생동물">

          {lastRegion?.animalSpawns && lastRegion.animalSpawns.length > 0 ? (

            lastRegion.animalSpawns.map((animal) => (

              <div className="er-extra-line" key={animal.animalType}>

                <strong>{animal.animalTypeKorName}</strong>

                <span>{animal.spawnCount}마리</span>

              </div>

            ))

          ) : (

            <span className="er-muted">1일차 아침 스폰 정보 없음</span>

          )}

        </InfoBlock>



        <InfoBlock title="사냥 크레딧">

          {huntingCredit ? (

            <>

              <div className="er-extra-line">

                <strong>처치자</strong>

                <span>{huntingCredit.totalKillerCredit} 크레딧</span>

              </div>

              <div className="er-extra-line">

                <strong>팀</strong>

                <span>{huntingCredit.teamCredit} 크레딧</span>

              </div>

            </>

          ) : (

            <span className="er-muted">크레딧 계산 정보 없음</span>

          )}

        </InfoBlock>

      </div>



      {hasLateGameMaterialInfo && (
        <div className="er-late-material-box">
          <div className="er-late-material-section">
            <div className="er-late-material-title">후반 재료 미리 챙기기</div>
            <MaterialCountChipList
              materialCounts={candidate.farmableLateGameMaterialCounts}
              materialItems={materialItems}
              emptyText="이 루트에서 미리 챙길 후반 일반 재료가 없어요."
            />
          </div>

          <div className="er-late-material-section">
            <div className="er-late-material-title">이 루트에서 못 줍는 후반 재료</div>
            <MaterialCountChipList
              materialCounts={candidate.remainingLateGameNormalMaterialCounts}
              materialItems={materialItems}
              emptyText="이 루트에서 필요한 후반 일반 재료를 모두 챙길 수 있어요."
            />
          </div>

          <div className="er-late-material-section">
            <div className="er-late-material-title">후반 특수 재료</div>
            <MaterialCountChipList
              materialCounts={candidate.lateGameSpecialMaterialCounts}
              materialItems={materialItems}
              emptyText="필요한 후반 특수 재료가 없어요."
            />
          </div>
        </div>
      )}

      {candidate.fieldDropFoods && candidate.fieldDropFoods.length > 0 && (

        <div className="er-field-foods">

          <strong>루트 중 상자 음식</strong>

          <div className="er-material-chip-row">

            {candidate.fieldDropFoods.flatMap((region) =>

              region.items.map((item) => (

                <MaterialIconChip

                  key={`${region.areaCode}-${item.itemCode}`}

                  itemCode={item.itemCode}

                  materialItems={materialItems}

                  prefix={region.regionName}

                />

              )),

            )}

          </div>

        </div>

      )}

    </article>

  );

}



type InfoBlockProps = {

  title: string;

  children: ReactNode;

};



function InfoBlock({ title, children }: InfoBlockProps) {

  return (

    <div className="er-info-block">

      <h4>{title}</h4>

      {children}

    </div>

  );

}



type MaterialCountMap = Record<string, number> | undefined | null;



function hasMaterialCounts(materialCounts: MaterialCountMap) {

  return materialCounts != null && Object.keys(materialCounts).length > 0;

}



// Map 형태의 재료 목록 렌더링하는 helper 메소드

function MaterialCountChipList({

  materialCounts,

  materialItems,

  emptyText,

}: {

  materialCounts: MaterialCountMap;

  materialItems?: RouteMaterialItemMap;

  emptyText: string;

}) {

  if (!hasMaterialCounts(materialCounts)) {

    return <span className="er-text-muted">{emptyText}</span>;

  }



  return (

    <div className="er-material-chip-list">

      {Object.entries(materialCounts ?? {}).map(([itemCodeText, count]) => {

        const itemCode = Number(itemCodeText);



        return (

          <MaterialIconChip

            key={itemCodeText}

            itemCode={itemCode}

            count={count}

            materialItems={materialItems}

          />

        );

      })}

    </div>

  );

}

