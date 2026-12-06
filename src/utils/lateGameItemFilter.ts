import type { RouteEquipItemOption, RouteItemOptionResponse } from "../api/routeMakerApi";

// 샤드 강화(진홍/새벽)는 완제품 초월 무기를 재료로 하는 파생 무기다.
// 후반 '기본 목표 장비'로 선택하면 최하위 재료 계산의 의도와 맞지 않아 제외한다.
// 이름에 단어가 포함되어 있을 뿐인 다른 무기는 제외하지 않도록 접미사만 검사한다.
const SHARD_UPGRADE_SUFFIX = /[-–—:：]\s*(?:진홍|새벽|crimson|dawnlight)\s*$/iu;

export function isShardUpgradedWeapon(item: RouteEquipItemOption): boolean {
  return [item.itemNameKor, item.itemNameEn].some(
    (name) => typeof name === "string" && SHARD_UPGRADE_SUFFIX.test(name.trim()),
  );
}

/** 후반 장비 선택 전용: 무기 목록만 변경하고 다른 부위/원본 배열은 보존한다. */
export function filterLateGameItemOptions(options: RouteItemOptionResponse): RouteItemOptionResponse {
  return {
    ...options,
    weaponOptions: options.weaponOptions.filter((item) => !isShardUpgradedWeapon(item)),
  };
}
