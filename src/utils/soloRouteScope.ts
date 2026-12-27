import type { RouteCandidate, RouteMakeResponse } from "../api/routeMakerApi";
/** 백엔드 요청 옵션에 추가해, 구형 응답에도 동일한 화면 정책을 보장한다. */
export function isSoloRouteWithinLimit(c: RouteCandidate): boolean {
  if (c.totalRegions !== 1 && c.totalRegions !== 2) return false;
  if (c.routeSteps.length !== c.totalRegions) return false;
  if (c.completed) return true;
  return c.totalRegions === 1 ? c.deliveryType === "ONE_REGION_ONE_DELIVERY"
    : c.deliveryType === "TWO_REGION_ONE_DELIVERY";
}
export function withinSoloRouteLimit(response: RouteMakeResponse): RouteMakeResponse {
  return { ...response, candidates: response.candidates.filter(isSoloRouteWithinLimit) };
}
