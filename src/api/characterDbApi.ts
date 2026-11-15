import axios from "axios";

// 캐릭터 DB 보는 창에서 사용하는 캐릭 API

export type CharDBListItem = {
  characterNum: number;
  charCode: string;
  charName: string;
  charKorName?: string;
  portraitUrl: string;
  weaponTypes: string[]; // enum이면 string으로 우선 처리
  skillIconUrls: Record<string, string>;
  // 필요하면 baseHp,baseAtk 등도 여기에 포함
};

export type CharDBStatRow = {
  label: string; // EX: "공격력"
  level1: number;
  level20: number;
  growth: number; // +3.8 같은 성장치(표시는 프론트에서 + 붙여도 됨)
};

export type WeaponStatSection = {
  weaponType: string;

  atkSpdPerLevel: number | null;
  skillAmpPerLevel: number | null;
  atkAmpPerLevel: number | null;
  statReady: boolean | null;

  weaponBaseAttackSpeed: number | null;
  weaponBaseAttackRange: number | null;

  displayAttackRange: number | null;
  attackRangeOverride: number | null;
  rangeReady: boolean | null;
  attackRangeNote: string | null;
};

export type CharDBDetail = {
  characterNum: number;
  charCode: string;
  charName: string;
  charKorName?: string;
  portraitUrl: string;

  baseAtkRange: number;

  basicStats: CharDBStatRow[];
  weaponStats: WeaponStatSection[];
};

// const api = axios.create({
//   baseURL: import.meta.env.VITE_API_BASE_URL ?? "",
// });

const api = axios.create({ baseURL: "" });

export async function fetchCharDBList(
  signal?: AbortSignal,
): Promise<CharDBListItem[]> {
  const res = await api.get<CharDBListItem[]>("/api/characterDB", { signal });
  return res.data;
}

export async function fetchCharDBDetail(
  characterNum: number,
  signal?: AbortSignal,
): Promise<CharDBDetail> {
  const res = await api.get<CharDBDetail>(
    `/api/characterDB/num/${characterNum}`,
    { signal },
  );
  return res.data;
}
