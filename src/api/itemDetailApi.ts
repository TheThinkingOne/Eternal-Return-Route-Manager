import axios from "axios";
import { API_BASE } from "./apiConfig";

export type ItemSpawnRegion = { regionId: number; areaCode: number; name: string };
export type ItemStat = { name: string; value: string };
export type ItemMaterialNode = {
  itemCode: number;
  nameKor: string | null;
  nameEn: string | null;
  grade: string | null;
  imageUrl: string | null;
  quantity: number;
  craftYield: number;
  acquisitionHint: string;
  regions: ItemSpawnRegion[];
  stats: ItemStat[];
  uniqueEffects: string[];
  materials: ItemMaterialNode[];
};
export type ItemDetail = {
  itemCode: number;
  nameKor: string | null;
  nameEn: string | null;
  grade: string | null;
  kind: "EQUIP" | "CRAFT";
  imageUrl: string | null;
  stats: ItemStat[];
  uniqueEffects: string[];
  directMaterials: ItemMaterialNode[];
  baseMaterials: ItemMaterialNode[];
};

// One shared cache for solo/team route tooltips (and the future item catalogue).
// Keep already fetched details for 24 hours, including after page refresh/navigation.
// Bump CACHE_VERSION after an item/recipe/spawn-data patch to discard old entries.
const CACHE_VERSION = "v1";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PERSISTED_DETAILS = 120;
const STORAGE_PREFIX = `er-root-manager:item-detail:${CACHE_VERSION}:${API_BASE}:`;

type CachedDetail = { savedAt: number; expiresAt: number; detail: ItemDetail };
const memoryCache = new Map<number, CachedDetail>();
const pendingRequests = new Map<number, Promise<ItemDetail>>();

function isItemDetail(value: unknown, code: number): value is ItemDetail {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<ItemDetail>;
  return data.itemCode === code && Array.isArray(data.stats) &&
    Array.isArray(data.directMaterials) && Array.isArray(data.baseMaterials) &&
    Array.isArray(data.uniqueEffects);
}

function getPersisted(code: number): CachedDetail | null {
  if (typeof window === "undefined") return null;
  const key = `${STORAGE_PREFIX}${code}`;
  try {
    const text = window.localStorage.getItem(key);
    if (!text) return null;
    const entry = JSON.parse(text) as CachedDetail;
    if (!Number.isFinite(entry.expiresAt) || entry.expiresAt <= Date.now() ||
        !isItemDetail(entry.detail, code)) {
      window.localStorage.removeItem(key);
      return null;
    }
    return entry;
  } catch {
    // The user may have disabled storage or a stale entry may be malformed.
    return null;
  }
}

function persist(code: number, entry: CachedDetail): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${code}`, JSON.stringify(entry));
    const current: { key: string; savedAt: number }[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(STORAGE_PREFIX)) continue;
      try {
        const raw = window.localStorage.getItem(key);
        const parsed = JSON.parse(raw || "null") as Partial<CachedDetail> | null;
        if (!parsed || !Number.isFinite(parsed.expiresAt) ||
            (parsed.expiresAt as number) <= Date.now()) {
          window.localStorage.removeItem(key);
          i--; // The indexes shift after deletion.
        } else {
          current.push({ key, savedAt: parsed.savedAt || 0 });
        }
      } catch {
        window.localStorage.removeItem(key);
        i--;
      }
    }
    current.sort((a, b) => a.savedAt - b.savedAt);
    for (const { key } of current.slice(0, Math.max(0, current.length - MAX_PERSISTED_DETAILS))) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Quota/privacy errors should not prevent the tooltip from working.
    // The in-memory cache still prevents repeated requests in the current tab.
  }
}

function remember(detail: ItemDetail): void {
  const now = Date.now();
  const entry: CachedDetail = { savedAt: now, expiresAt: now + CACHE_TTL_MS, detail };
  memoryCache.set(detail.itemCode, entry);
  if (memoryCache.size > MAX_PERSISTED_DETAILS) {
    memoryCache.delete(memoryCache.keys().next().value!);
  }
  persist(detail.itemCode, entry);
}

export function fetchItemDetail(itemCode: number): Promise<ItemDetail> {
  if (!Number.isSafeInteger(itemCode) || itemCode <= 0) {
    return Promise.reject(new Error("잘못된 아이템 코드입니다."));
  }

  const memory = memoryCache.get(itemCode);
  if (memory) {
    if (memory.expiresAt > Date.now()) return Promise.resolve(memory.detail);
    memoryCache.delete(itemCode);
  }

  const pending = pendingRequests.get(itemCode);
  if (pending) return pending;

  const persisted = getPersisted(itemCode);
  if (persisted) {
    memoryCache.set(itemCode, persisted);
    return Promise.resolve(persisted.detail);
  }

  const request = axios.get<ItemDetail>(`${API_BASE}/items/${itemCode}/detail`)
    .then(response => {
      if (!isItemDetail(response.data, itemCode)) throw new Error("잘못된 아이템 상세 응답입니다.");
      remember(response.data);
      pendingRequests.delete(itemCode);
      return response.data;
    })
    .catch((error: unknown) => {
      pendingRequests.delete(itemCode); // Retry on the next hover if the request failed.
      throw error;
    });
  pendingRequests.set(itemCode, request);
  return request;
}
