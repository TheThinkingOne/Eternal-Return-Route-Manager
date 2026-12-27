/**
 * 최근 루트 검색의 "입력 조건"만 저장한다. 루트 결과와 개인 정보는 저장하지 않는다.
 * 로그인/DB 없이 동일 브라우저·동일 출처에서 복원 가능하다.
 */
export const ROUTE_PRESET_SLOTS = ["weapon", "chest", "head", "arm", "leg"] as const;
export type RoutePresetSlot = (typeof ROUTE_PRESET_SLOTS)[number];
export type RoutePresetGear = Record<RoutePresetSlot, number | null>;
export type RoutePresetGearNames = Record<RoutePresetSlot, string | null>;
export type RoutePresetGearImages = Record<RoutePresetSlot, string | null>;
export type RoutePresetMode = "SOLO" | "TEAM";

export interface RoutePresetPlayer {
  characterNum: number;
  weaponType: string;
  epic: RoutePresetGear;
  late: RoutePresetGear; // 현재 팀 화면에는 후반 장비 선택 기능이 없으므로 전부 null
  // 선택 당시 이름은 카드 표시용 스냅샷일 뿐이다. 유효성 검사는 항상 itemCode로 한다.
  displayNames?: { epic: RoutePresetGearNames; late: RoutePresetGearNames };
  displayImages?: { epic?: RoutePresetGearImages; late?: RoutePresetGearImages };
}

export interface RoutePreset {
  id: string;
  mode: RoutePresetMode;
  players: RoutePresetPlayer[];
  searchedAt: number;
}

const STORAGE_KEY = "er-root-manager:recent-route-presets:v1";
const MAX_PER_MODE = 10;
let fallbackCache: RoutePreset[] = [];

export function emptyPresetGear(): RoutePresetGear {
  return { weapon: null, chest: null, head: null, arm: null, leg: null };
}

export function emptyPresetImages(): RoutePresetGearImages {
  return { weapon: null, chest: null, head: null, arm: null, leg: null };
}

function validItemCode(code: unknown): code is number {
  return Number.isSafeInteger(code) && (code as number) > 0;
}

function validGear(gear: unknown): gear is RoutePresetGear {
  if (gear === null || typeof gear !== "object") return false;
  const g = gear as Record<string, unknown>;
  return ROUTE_PRESET_SLOTS.every(slot => g[slot] === null || validItemCode(g[slot]));
}

function validNameGear(gear: unknown): gear is RoutePresetGearNames {
  if (gear === null || typeof gear !== "object") return false;
  const g = gear as Record<string, unknown>;
  return ROUTE_PRESET_SLOTS.every(slot => g[slot] === null ||
    (typeof g[slot] === "string" && (g[slot] as string).length <= 100));
}

function validImageGear(gear: unknown): gear is RoutePresetGearImages {
  if (gear === null || typeof gear !== "object") return false;
  const g = gear as Record<string, unknown>;
  return ROUTE_PRESET_SLOTS.every(slot => g[slot] === null || (
    typeof g[slot] === "string" && (g[slot] as string).startsWith("/assets/") &&
    (g[slot] as string).length < 400
  ));
}

function validPreset(value: unknown): value is RoutePreset {
  if (value === null || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== "string" || v.id.length > 128) return false;
  if (v.mode !== "SOLO" && v.mode !== "TEAM") return false;
  if (typeof v.searchedAt !== "number" || !Number.isFinite(v.searchedAt) || v.searchedAt < 0 || v.searchedAt > 8640000000000000) return false;
  if (!Array.isArray(v.players) || v.players.length !== (v.mode === "SOLO" ? 1 : 3)) return false;
  return v.players.every(player => {
    if (player === null || typeof player !== "object") return false;
    const p = player as Record<string, unknown>;
    return validItemCode(p.characterNum) &&
      typeof p.weaponType === "string" && p.weaponType.length > 0 && p.weaponType.length < 100 &&
      validGear(p.epic) && validGear(p.late) &&
      (p.displayNames === undefined || (
        typeof p.displayNames === "object" && p.displayNames !== null &&
        validNameGear((p.displayNames as Record<string, unknown>).epic) &&
        validNameGear((p.displayNames as Record<string, unknown>).late)
      )) &&
      (p.displayImages === undefined || (
        typeof p.displayImages === "object" && p.displayImages !== null &&
        ((p.displayImages as Record<string, unknown>).epic === undefined ||
          validImageGear((p.displayImages as Record<string, unknown>).epic)) &&
        ((p.displayImages as Record<string, unknown>).late === undefined ||
          validImageGear((p.displayImages as Record<string, unknown>).late))
      ));
  });
}

function readAll(): RoutePreset[] {
  try {
    if (typeof localStorage === "undefined") return fallbackCache;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(validPreset) : [];
  } catch {
    return fallbackCache;
  }
}

function writeAll(items: RoutePreset[]) {
  fallbackCache = items;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // 사생활 보호 모드 / 저장공간 부족 시에도 루트 검색 자체는 진행 가능
  }
}

function signature(mode: RoutePresetMode, players: RoutePresetPlayer[]) {
  return JSON.stringify([mode, players.map(p => [
    p.characterNum, p.weaponType,
    ROUTE_PRESET_SLOTS.map(s => p.epic[s]),
    ROUTE_PRESET_SLOTS.map(s => p.late[s]),
  ])]);
}

export function listRecentRoutePresets(mode: RoutePresetMode): RoutePreset[] {
  return readAll().filter(x => x.mode === mode)
    .sort((a, b) => b.searchedAt - a.searchedAt).slice(0, MAX_PER_MODE);
}

/** 동일한 세팅은 기록을 중복 생성하지 않고 최신 사용 시각만 갱신한다. */
export function saveRecentRoutePreset(mode: RoutePresetMode, players: RoutePresetPlayer[]): RoutePreset[] {
  const existing = readAll();
  const now = Date.now();
  const key = signature(mode, players);
  const previous = existing.find(p => signature(p.mode, p.players) === key);
  const item: RoutePreset = {
    id: previous?.id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    mode,
    players,
    searchedAt: now,
  };
  const otherItems = existing.filter(p => p.id !== previous?.id);
  const combined = [item, ...otherItems]
    .sort((a, b) => b.searchedAt - a.searchedAt)
    .filter((p, index, arr) => arr.slice(0, index).filter(other => other.mode === p.mode).length < MAX_PER_MODE);
  writeAll(combined);
  return listRecentRoutePresets(mode);
}

export function removeRecentRoutePreset(id: string, mode: RoutePresetMode): RoutePreset[] {
  writeAll(readAll().filter(p => !(p.id === id && p.mode === mode)));
  return listRecentRoutePresets(mode);
}

/** 이전 버전 기록의 이미지 메타데이터만 보완한다. 검색 시각과 정렬 순서는 유지한다. */
export function hydrateRoutePresetImages(
  id: string, mode: RoutePresetMode, playerIndex: number,
  images: { epic?: RoutePresetGearImages; late?: RoutePresetGearImages },
): void {
  const items = readAll();
  let changed = false;
  const updated = items.map(item => {
    if (item.id !== id || item.mode !== mode || !item.players[playerIndex]) return item;
    const players = item.players.map((player, index) => {
      if (index !== playerIndex) return player;
      changed = true;
      return { ...player, displayImages: {
        ...player.displayImages,
        ...images,
      }};
    });
    return { ...item, players };
  });
  if (changed) writeAll(updated);
}
