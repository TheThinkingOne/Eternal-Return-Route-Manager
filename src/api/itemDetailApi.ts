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

// Shared cache: hovering the same equipment on solo/team routes makes one request.
const detailCache = new Map<number, Promise<ItemDetail>>();
export function fetchItemDetail(itemCode: number): Promise<ItemDetail> {
  if (!Number.isSafeInteger(itemCode) || itemCode <= 0) {
    return Promise.reject(new Error("잘못된 아이템 코드입니다."));
  }
  const cached = detailCache.get(itemCode);
  if (cached) return cached;
  const request = axios.get<ItemDetail>(`${API_BASE}/items/${itemCode}/detail`)
    .then(response => response.data)
    .catch((error: unknown) => {
      detailCache.delete(itemCode); // retry after temporary server errors
      throw error;
    });
  detailCache.set(itemCode, request);
  return request;
}
