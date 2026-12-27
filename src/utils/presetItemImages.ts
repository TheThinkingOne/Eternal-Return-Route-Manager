import type { RouteEquipItemOption, RouteItemOptionResponse } from "../api/routeMakerApi";
import {
  ROUTE_PRESET_SLOTS, type RoutePresetGearImages, type RoutePresetGear,
  type RoutePresetSlot,
} from "./routePresetStorage";

export const WEAPON_TYPE_NAMES: Record<string, string> = {
  PISTOL: "권총", GLOVE: "글러브", GUITAR: "기타", DAGGER: "단검", AXE: "도끼",
  ASSAULT_RIFLE: "돌격소총", RAPIER: "레이피어", HAMMER: "망치", BAT: "방망이",
  CROSSBOW: "석궁", DUAL_SWORDS: "쌍검", NUNCHAKU: "쌍절곤", ARCANA: "아르카나",
  SHURIKEN: "암기", DIRECT_FIRE: "암기", TWO_HANDED_SWORD: "양손검", TWO_HAND_SWORD: "양손검",
  SNIPER_RIFLE: "저격총", SPEAR: "창", WHIP: "채찍", CAMERA: "카메라",
  TONFA: "톤파", THROW: "투척", HIGH_ANGLE_FIRE: "투척", BOW: "활",
  VF_PROSTHETIC: "VF 의수", VF_ARM: "VF 의수",
};
export function weaponTypeName(type: string): string { return WEAPON_TYPE_NAMES[type] ?? type; }

const WEAPON_FOLDER: Record<string, string> = {
  DIRECT_FIRE: "shuriken", SHURIKEN: "shuriken", HIGH_ANGLE_FIRE: "throw", THROW: "throw",
  TWO_HAND_SWORD: "twohandedsword", TWO_HANDED_SWORD: "twohandedsword",
  ONE_HAND_SWORD: "dagger", DAGGER: "dagger", ASSAULT_RIFLE: "assultrifle",
  SNIPER_RIFLE: "sniperrifle", DUAL_SWORDS: "dualsword", VF_PROSTHETIC: "vfprosthetic",
  VF_ARM: "vfprosthetic",
};
const OPTION_KEYS: Record<RoutePresetSlot, keyof RouteItemOptionResponse> = {
  weapon: "weaponOptions", chest: "chestOptions", head: "headOptions", arm: "armOptions", leg: "legOptions",
};
export function presetItemImageUrl(item: RouteEquipItemOption, slot: RoutePresetSlot, weaponType: string): string | null {
  if (item.imageUrl?.startsWith("/assets/")) return item.imageUrl;
  const slug = (item.slug || item.itemNameEn || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!slug) return null;
  const grade = ({ EPIC: "epic", LEGEND: "legendary", LEGENDARY: "legendary",
    MYTHIC: "mythic", TRANSCENDENT: "mythic" } as Record<string,string>)[item.itemGrade || ""] || "epic";
  if (slot === "weapon") {
    if (grade === "mythic") return `/assets/equipitems_mythicweapon/${slug}.png`;
    const key = item.weaponType || weaponType;
    const folder = WEAPON_FOLDER[key] || key.toLowerCase().replace(/_/g, "");
    return `/assets/equipitems_${grade}weapon/${folder}/${slug}.png`;
  }
  return `/assets/equipitems_${grade}/${slot}/${slug}.png`;
}
export function presetImagesFromSelection(
  selected: Record<RoutePresetSlot, RouteEquipItemOption | null>, weaponType: string,
): RoutePresetGearImages {
  const out = {} as RoutePresetGearImages;
  for (const slot of ROUTE_PRESET_SLOTS) {
    const item = selected[slot];
    out[slot] = item ? presetItemImageUrl(item, slot, weaponType) : null;
  }
  return out;
}
export function presetImagesFromOptions(saved: RoutePresetGear, options: RouteItemOptionResponse, weaponType: string) {
  const out = {} as RoutePresetGearImages;
  for (const slot of ROUTE_PRESET_SLOTS) {
    const choices = options[OPTION_KEYS[slot]] as RouteEquipItemOption[] | undefined;
    const match = choices?.find(item => item.itemCode === saved[slot]);
    out[slot] = match ? presetItemImageUrl(match, slot, weaponType) : null;
  }
  return out;
}
