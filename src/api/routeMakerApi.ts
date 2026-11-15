import axios from "axios";
import { API_BASE } from "./apiConfig";

const routeMakerApi = axios.create({
  baseURL: `${API_BASE}/root-maker`,
});

export type RouteWeaponTypeOption = {
  weaponType: string;
  weaponTypeKorName?: string;
  weaponTypeImageUrl?: string;
};

export type RouteCharacterOption = {
  characterNum: number;
  charName: string;
  charKorName?: string;
  charCode: string;
  portraitUrl?: string;
  weaponTypes: RouteWeaponTypeOption[];
};

// 아이템 슬러그, 이미지 경로 추가
export type RouteEquipItemOption = {
  itemCode: number;
  itemNameKor?: string;
  itemNameEn?: string;
  itemGrade?: string;
  equipItemSlot?: string;
  weaponType?: string;
  slug?: string | null;
  imageUrl?: string | null;
};

export type RouteItemOptionResponse = {
  weaponOptions: RouteEquipItemOption[];
  chestOptions: RouteEquipItemOption[];
  headOptions: RouteEquipItemOption[];
  armOptions: RouteEquipItemOption[];
  legOptions: RouteEquipItemOption[];

  requiredSlots?: string[];
  excludedSlots?: string[];
  specialRuleNotice?: string | null;
};

export type RouteMakeRequest = {
  characterNum: number;
  weaponType: string;
  selectedItemCodes: number[];
  onlyTwoRegionOneDeliveryOrLess?: boolean;
  selectedLateGameItemCodes?: number[];
};

export type RouteRegionStep = {
  stepOrder: number;
  regionId: number;
  areaCode: number;
  regionCode: string;
  regionName: string;
  hasHyperLoop: boolean;
  matchedItemCodes: number[];
};

export type RouteSimpleItem = {
  itemCode: number;
  itemNameKor?: string;
  itemNameEn?: string;
};

export type RouteFoodSource = {
  sourceType: string;
  sourceTypeKorName: string;
  displayOrder: number;
  obtainableItems: RouteSimpleItem[];
};

export type RouteAnimalSpawn = {
  animalType: string;
  animalTypeKorName: string;
  spawnCount: number;
  killerCredit: number;
  teamCredit: number;
};

export type RouteHuntingCredit = {
  timing: string;
  timingKorName: string;
  timingEngName?: string;
  totalKillerCredit: number;
  teamCredit: number;
  includedAnimalTypes: string[];
};

export type RouteRegionExtraInfo = {
  regionId: number;
  areaCode: number;
  regionName: string;
  regionCode: string;
  hasFlower: boolean;
  hasAppleTree: boolean;
  animalSpawns?: RouteAnimalSpawn[];
  foodSources?: RouteFoodSource[];
  day1MorningHuntingCredit?: RouteHuntingCredit;
};

export type RouteFieldDropFood = {
  areaCode: number;
  regionCode: string;
  regionName: string;
  items: RouteSimpleItem[];
};

export type RouteMaterialItem = {
  itemCode: number;
  itemNameKor?: string | null;
  itemNameEn?: string | null;
  slug?: string | null;
  imageUrl?: string | null;
};

export type RouteMaterialItemMap = Record<string, RouteMaterialItem>;


export type RouteCandidate = {
  routeSteps: RouteRegionStep[];
  totalRegions: number;
  completed: boolean;
  canReduceRouteDelivery: boolean;
  deliveryType: string;
  deliveryItemCode?: number | null;
  deliveryItemNameKor?: string | null;
  deliveryItemQuantity?: number | null;
  lastRegionExtraInfo?: RouteRegionExtraInfo | null;
  fieldDropFoods?: RouteFieldDropFood[];

  // 5보라템 외에 설정된 루트에서 후반아이템의 재료 파밍 가능 여부 확인
  farmableLateGameMaterialCounts?: Record<string, number>;
  remainingLateGameNormalMaterialCounts?: Record<string, number>;
  lateGameSpecialMaterialCounts?: Record<string, number>;
};

export type RouteMakeResponse = {
  selectedItemCodes: number[];
  requiredMaterialCodes: number[];
  requiredMaterialCounts: Record<string, number>;
  candidates: RouteCandidate[];
  // 후반 아이템 재료 파악을 위한 변수
  lateGameRequiredMaterialCounts?: Record<string, number>;
  lateGameNormalMaterialCounts?: Record<string, number>;
  lateGameSpecialMaterialCounts?: Record<string, number>;

  /**
   * 루트 결과에서 원재료 itemCode를 이미지/이름으로 표시하기 위한 메타데이터.
   * key는 itemCode 문자열이다.
   */
  materialItems?: RouteMaterialItemMap;
};

export async function fetchRouteCharacters(): Promise<RouteCharacterOption[]> {
  const res = await routeMakerApi.get<RouteCharacterOption[]>("/characters");
  return res.data;
}

export async function fetchRouteItemOptions(
  characterNum: number,
  weaponType: string,
): Promise<RouteItemOptionResponse> {
  const res = await routeMakerApi.get<RouteItemOptionResponse>("/item-options", {
    params: { characterNum, weaponType },
  });

  return res.data;
}

export async function fetchLateGameItemOptions(
  characterNum: number,
  weaponType: string,
): Promise<RouteItemOptionResponse> {
  const res = await routeMakerApi.get<RouteItemOptionResponse>("/late-game-item-options", {
    params: { characterNum, weaponType },
  });

  return res.data;
}

export async function makeRoutes(
  request: RouteMakeRequest,
): Promise<RouteMakeResponse> {
  const res = await routeMakerApi.post<RouteMakeResponse>("/routes", request);
  return res.data;
}
