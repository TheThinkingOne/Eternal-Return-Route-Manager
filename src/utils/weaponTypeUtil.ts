export const WEAPON_TYPE_KOR_NAMES: Record<string, string> = {
  PISTOL: "권총",
  GLOVE: "글러브",
  GUITAR: "기타",
  ONE_HAND_SWORD: "단검",
  AXE: "도끼",
  ASSAULT_RIFLE: "돌격소총",
  RAPIER: "레이피어",
  HAMMER: "망치",
  BAT: "방망이",
  CROSSBOW: "석궁",
  DUAL_SWORDS: "쌍검",
  NUNCHAKU: "쌍절곤",
  ARCANA: "아르카나",
  DIRECT_FIRE: "암기",
  TWO_HAND_SWORD: "양손검",
  SNIPER_RIFLE: "저격총",
  SPEAR: "창",
  WHIP: "채찍",
  CAMERA: "카메라",
  TONFA: "톤파",
  HIGH_ANGLE_FIRE: "투척",
  BOW: "활",
  VF_ARM: "VF 의수",
};

export function getWeaponTypeKorName(
  weaponType: string | null | undefined
): string {
  if (!weaponType) {
    return "알 수 없음";
  }

  return WEAPON_TYPE_KOR_NAMES[weaponType] ?? weaponType;
}