import axios from "axios";

export type RouteWeaponTypeOption = {
  weaponType: string;
  weaponTypeKorName?: string;
  weaponTypeImageUrl?: string;
};

export type Character = {
  characterNum: number;
  charCode: string;
  charName: string;
  charKorName?: string;
  weaponTypes?: Array<string | RouteWeaponTypeOption>;
  baseHp?: number;
  hpPerLevel?: number;
  baseDef?: number;
  defPerLevel?: number;
  baseAtk?: number;
  atkPerLevel?: number;
  baseAtkSpd?: number;
  atkSpdPerLevel?: number;
  baseAtkRange?: number;
  skillAmpPerLevel?: number;
  portraitUrl: string;
  skillIconUrls?: Record<string, string>;
};

const api = axios.create({
  baseURL: "",
});

export async function fetchChars(): Promise<Character[]> {
  const res = await api.get<Character[]>("/api/characters");
  return res.data;
}
