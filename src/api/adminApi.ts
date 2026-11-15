import { API_BASE } from "./apiConfig";

export const ADMIN_TOKEN_KEY = "erRootAdminAccessToken";
export const ADMIN_USER_KEY = "erRootAdminUserName";

export type AdminLoginResponse = {
  accessToken: string;
  tokenType?: string | null;
  expiresInSeconds?: number | null;
  userName?: string | null;
};

export type AdminSyncResult = {
  success: boolean;
  target: string;
  message: string;
  affectedCount?: number | null;
  executedAt?: string | null;
};

export type AdminAssetFile = {
  id: number;
  category: string;
  subFolder?: string | null;
  assetKey: string;
  fileName: string;
  publicUrl: string;
  fileSizeBytes?: number | null;
  contentType?: string | null;
  uploadedAt?: string | null;
  updatedAt?: string | null;
};

export type AdminAssetResponse = {
  success: boolean;
  message: string;
  assetFile?: AdminAssetFile | null;
};

export type AdminItemUpsertResponse = {
  success: boolean;
  message: string;
  itemTable: string;
  itemCode: number;
  itemNameKor?: string | null;
  itemNameEn?: string | null;
  itemSlug?: string | null;
};

export type AdminCraftItemUpsertRequest = {
  itemCode: number;
  itemGrade?: string | null;
  craftItemEngName: string;
  craftItemKorName: string;
  itemSlug?: string | null;
  craftItemType?: string | null;
  itemType?: string | null;
  makeMaterial1?: number | null;
  makeMaterial2?: number | null;
};

export type AdminEquipItemUpsertRequest = {
  itemCode: number;
  itemGrade: string;
  itemNameEn: string;
  itemNameKr: string;
  itemSlug?: string | null;
  equipItemSlot: string;
  weaponType?: string | null;
  apiWeaponType?: string | null;
  makeMaterial1?: number | null;
  makeMaterial2?: number | null;
};

export const adminAssetCategories = [
  "CHARACTERS",
  "CRAFT_ITEMS",
  "WILD_ANIMAL",
  "WEAPON_GROUP",
  "EQUIP_ITEMS_BASIC_WEAPON",
  "EQUIP_ITEMS_EPIC_WEAPON",
  "EQUIP_ITEMS_LEGENDARY_WEAPON",
  "EQUIP_ITEMS_MYTHIC_WEAPON",
  "EQUIP_ITEMS_EPIC",
  "EQUIP_ITEMS_LEGENDARY",
  "EQUIP_ITEMS_MYTHIC",
] as const;

export const itemGrades = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGEND", "MYTHIC"] as const;
export const craftItemTypes = ["FIELD_DROP", "GATHERING", "MAKE_MATERIAL", "SPECIAL"] as const;
export const itemTypes = ["WEAPON", "ARMOR", "CONSUMABLE", "SPECIAL", "MATERIAL", "UNKNOWN", "FOOD"] as const;
export const equipItemSlots = ["WEAPON", "CHEST", "HEAD", "ARM", "LEG"] as const;
export const weaponTypes = [
  "PISTOL",
  "GLOVE",
  "GUITAR",
  "ONE_HAND_SWORD",
  "AXE",
  "ASSAULT_RIFLE",
  "RAPIER",
  "HAMMER",
  "BAT",
  "CROSSBOW",
  "DUAL_SWORDS",
  "NUNCHAKU",
  "ARCANA",
  "DIRECT_FIRE",
  "TWO_HAND_SWORD",
  "SNIPER_RIFLE",
  "SPEAR",
  "WHIP",
  "CAMERA",
  "TONFA",
  "HIGH_ANGLE_FIRE",
  "BOW",
  "VF_ARM",
] as const;

const categoriesRequiringSubFolder = new Set([
  "CHARACTERS",
  "EQUIP_ITEMS_EPIC_WEAPON",
  "EQUIP_ITEMS_LEGENDARY_WEAPON",
  "EQUIP_ITEMS_EPIC",
  "EQUIP_ITEMS_LEGENDARY",
  "EQUIP_ITEMS_MYTHIC",
]);

export function adminCategoryRequiresSubFolder(category: string) {
  return categoriesRequiringSubFolder.has(category);
}

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function isAdminLoggedIn() {
  return Boolean(getAdminToken());
}

export function saveAdminLogin(response: AdminLoginResponse) {
  localStorage.setItem(ADMIN_TOKEN_KEY, response.accessToken);
  if (response.userName) {
    localStorage.setItem(ADMIN_USER_KEY, response.userName);
  }
}

export function clearAdminLogin() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

async function readResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = data?.message || data?.error || `요청 실패 (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

async function adminFetch<T>(path: string, init: RequestInit = {}) {
  const token = getAdminToken();

  const headers = new Headers(init.headers || undefined);

  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 401 || response.status === 403) {
    clearAdminLogin();
  }

  return readResponse<T>(response);
}

export async function loginAdmin(username: string, password: string) {
  return adminFetch<AdminLoginResponse>("/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function runAdminSync(path: string) {
  return adminFetch<AdminSyncResult>(path, { method: "POST" });
}

export async function listAdminAssets(category?: string) {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return adminFetch<AdminAssetFile[]>(`/admin/assets${query}`);
}

export async function uploadAdminAsset(args: {
  category: string;
  subFolder?: string;
  assetKey: string;
  file: File;
}) {
  const formData = new FormData();
  formData.append("category", args.category);
  if (args.subFolder) {
    formData.append("subFolder", args.subFolder);
  }
  formData.append("assetKey", args.assetKey);
  formData.append("file", args.file);

  return adminFetch<AdminAssetResponse>("/admin/assets/upload", {
    method: "POST",
    body: formData,
  });
}

export async function deleteAdminAsset(args: {
  category: string;
  subFolder?: string;
  assetKey: string;
}) {
  const params = new URLSearchParams();
  params.set("category", args.category);
  if (args.subFolder) {
    params.set("subFolder", args.subFolder);
  }
  params.set("assetKey", args.assetKey);

  return adminFetch<AdminAssetResponse>(`/admin/assets?${params.toString()}`, {
    method: "DELETE",
  });
}

export async function upsertAdminCraftItem(payload: AdminCraftItemUpsertRequest) {
  return adminFetch<AdminItemUpsertResponse>("/admin/items/craft", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function upsertAdminEquipItem(payload: AdminEquipItemUpsertRequest) {
  return adminFetch<AdminItemUpsertResponse>("/admin/items/equip", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
