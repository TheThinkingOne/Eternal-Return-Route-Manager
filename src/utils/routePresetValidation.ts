import type {
  RouteCharacterOption, RouteEquipItemOption, RouteItemOptionResponse,
} from "../api/routeMakerApi";
import {
  ROUTE_PRESET_SLOTS, emptyPresetGear,
  type RoutePresetGear, type RoutePresetGearNames, type RoutePresetPlayer, type RoutePresetSlot,
} from "./routePresetStorage";

type SelectedGear = Record<RoutePresetSlot, RouteEquipItemOption | null>;
const OPTION_KEYS: Record<RoutePresetSlot, keyof RouteItemOptionResponse> = {
  weapon: "weaponOptions", chest: "chestOptions", head: "headOptions",
  arm: "armOptions", leg: "legOptions",
};
const SERVER_SLOT: Record<RoutePresetSlot, string> = {
  weapon: "WEAPON", chest: "CHEST", head: "HEAD", arm: "ARM", leg: "LEG",
};

export interface ResolvedPresetPlayer {
  character: RouteCharacterOption;
  epic: SelectedGear;
  late: SelectedGear;
  epicCodes: number[];
  lateCodes: number[];
}

export function presetGearFromSelection(gear: SelectedGear): RoutePresetGear {
  const saved = emptyPresetGear();
  for (const slot of ROUTE_PRESET_SLOTS) saved[slot] = gear[slot]?.itemCode ?? null;
  return saved;
}

export function presetNamesFromSelection(gear: SelectedGear): RoutePresetGearNames {
  const names = {} as RoutePresetGearNames;
  for (const slot of ROUTE_PRESET_SLOTS) {
    const item = gear[slot];
    names[slot] = item ? (item.itemNameKor || item.itemNameEn || `#${item.itemCode}`) : null;
  }
  return names;
}

/**
 * 캐릭터 + 무기군 + *현재 서버가 반환하는* 선택지에 대조한다.
 * 오래된 아이템 코드, 삭제된 무기군, 비활성 슬롯은 검색 전에 거절한다.
 */
export function validatePresetCharacter(player: RoutePresetPlayer, characters: RouteCharacterOption[]) {
  const char = characters.find(c => c.characterNum === player.characterNum);
  if (!char) throw new Error(`캐릭터 #${player.characterNum}은(는) 현재 선택할 수 없어.`);
  if (!(char.weaponTypes ?? []).some(w => w.weaponType === player.weaponType)) {
    throw new Error(`${char.charKorName || char.charName}: 저장된 무기군을 더 이상 사용할 수 없어.`);
  }
  return char;
}

export function resolvePresetPlayer(
  player: RoutePresetPlayer,
  characters: RouteCharacterOption[],
  itemOptions: RouteItemOptionResponse,
  lateOptions: RouteItemOptionResponse | null,
  mode: "SOLO" | "TEAM",
): ResolvedPresetPlayer {
  const char = validatePresetCharacter(player, characters);
  const label = char.charKorName || char.charName;
  const resolveGear = (saved: RoutePresetGear, options: RouteItemOptionResponse, required: boolean) => {
    const selected: SelectedGear = { weapon: null, chest: null, head: null, arm: null, leg: null };
    const requiredSlots = options.requiredSlots?.length ? options.requiredSlots :
      ROUTE_PRESET_SLOTS.map(slot => SERVER_SLOT[slot]);
    const codes: number[] = [];
    for (const slot of ROUTE_PRESET_SLOTS) {
      const code = saved[slot];
      const enabled = requiredSlots.includes(SERVER_SLOT[slot]);
      if (!enabled) {
        if (code !== null) throw new Error(`${label}: 현재는 ${SERVER_SLOT[slot]} 슬롯을 선택할 수 없어.`);
        continue;
      }
      if (code === null) {
        if (required) throw new Error(`${label}: 저장된 영웅 장비가 누락됐어 (${SERVER_SLOT[slot]}).`);
        continue;
      }
      const choices = options[OPTION_KEYS[slot]] as RouteEquipItemOption[];
      const match = choices.find(item => item.itemCode === code);
      if (!match) throw new Error(`${label}: 아이템 #${code}은(는) 현재 이 슬롯에서 선택할 수 없어.`);
      selected[slot] = match;
      codes.push(match.itemCode);
    }
    return { selected, codes };
  };
  const epic = resolveGear(player.epic, itemOptions, true);
  if (mode === "TEAM") {
    // 현재 팀 루트 API는 후반 장비를 받지 않음. 예전/잘못된 프리셋을 조용히 무시하지 않는다.
    if (ROUTE_PRESET_SLOTS.some(s => player.late[s] !== null)) {
      throw new Error(`${label}: 현재 3인 루트 화면은 후반 장비 선택을 지원하지 않아.`);
    }
    if (epic.codes.length !== 5) throw new Error(`${label}: 팀 루트는 영웅 장비 5개가 필요해.`);
    return { character: char, epic: epic.selected, late: { weapon: null, chest: null, head: null, arm: null, leg: null }, epicCodes: epic.codes, lateCodes: [] };
  }
  if (!lateOptions) throw new Error("후반 장비 목록을 확인하지 못했어.");
  const late = resolveGear(player.late, lateOptions, false);
  return { character: char, epic: epic.selected, late: late.selected, epicCodes: epic.codes, lateCodes: late.codes };
}
