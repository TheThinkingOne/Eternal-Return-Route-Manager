import axios from "axios";
import { API_BASE } from "./apiConfig";

const lumiaApi = axios.create({
  baseURL: `${API_BASE}/lumia`,
});

export type AnimalSpawnCategory =
  | "NORMAL"
  | "MUTANT"
  | "WEATHER_ONLY"
  | "SPECIAL_OBJECT"
  | string;

export type AnimalSpawnInfo = {
  animalType: string;
  animalNameKor: string;
  animalNameEn?: string | null;
  imageUrl?: string | null;
  spawnCount: number;
  killerCredit: number;
  teammateCredit?: number;
  teamCredit?: number;
  firstSpawnTimeText?: string | null;
  respawnCycleText?: string | null;
  spawnCategory?: AnimalSpawnCategory | null;
  displayOrder?: number;
};

export type RegionAnimalSpawnResponse = {
  regionId: number;
  areaCode: number;
  regionName: string;
  regionNameKor?: string | null;
  animals: AnimalSpawnInfo[];
};

export async function fetchAllRegionAnimalSpawns(): Promise<RegionAnimalSpawnResponse[]> {
  const res = await lumiaApi.get<RegionAnimalSpawnResponse[]>("/animal-spawns");
  return res.data;
}

export async function fetchRegionAnimalSpawns(
  areaCode: number,
): Promise<RegionAnimalSpawnResponse> {
  const res = await lumiaApi.get<RegionAnimalSpawnResponse>(
    `/animal-spawns/region/${areaCode}`,
  );
  return res.data;
}
