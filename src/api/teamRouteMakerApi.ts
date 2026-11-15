import axios from "axios";
import { API_BASE } from "./apiConfig";

const teamApi = axios.create({ baseURL: `${API_BASE}/team-root-maker` });

export type TeamOptimizationMode = "MIN_DELIVERY" | "EASY_FARMING";
export interface TeamMemberRequest {
  characterNum: number;
  weaponType: string;
  selectedItemCodes: number[];
}
export interface TeamRouteMakeRequest {
  members: TeamMemberRequest[];
  optimizationMode: TeamOptimizationMode;
  meetingRegionId: number | null;
}
export interface TeamRegion {
  regionId: number;
  areaCode: number;
  regionCode: string;
  regionName: string;
}
export interface TeamPickup {
  itemCode: number;
  quantity: number;
  ownQuantity: number;
  forOthersQuantity: number;
  location: "START" | "MEETING";
}
export interface TeamMemberPlan {
  playerNumber: number;
  characterNum: number;
  route: TeamRegion[];
  requiredMaterialCounts: Record<string, number>;
  pickups: TeamPickup[];
  extraMaterialTypeCount: number;
}
export interface TeamTransfer {
  fromPlayer: number;
  toPlayer: number;
  itemCode: number;
  quantity: number;
  source: "GATHER" | "DELIVERY";
}
export interface TeamDelivery {
  orderedByPlayer: number;
  itemCode: number;
  requiredQuantity: number;
  perDeliveryQuantity: number;
  deliveryCount: number;
  actualDeliveredQuantity: number;
}
export interface TeamCandidate {
  meetingRegion: TeamRegion;
  members: TeamMemberPlan[];
  transfers: TeamTransfer[];
  deliveries: TeamDelivery[];
  totalDeliveryCount: number;
  totalExtraMaterialTypes: number;
  totalTransferActions: number;
  totalVisitedRegions: number;
  estimatedDeliveryCredits: number;
}
export interface TeamRouteMakeResponse {
  totalExaminedCandidates: number;
  totalReturnedCandidates: number;
  maxExtraMaterialTypesPerMember: number;
  optimizationMode: TeamOptimizationMode;
  candidates: TeamCandidate[];
}

export async function makeTeamRoutes(body: TeamRouteMakeRequest): Promise<TeamRouteMakeResponse> {
  const { data } = await teamApi.post<TeamRouteMakeResponse>("/routes", body);
  return data;
}

/** V3에 없는 목록 조회는 동봉한 작은 GET 컨트롤러로 추가한다. */
export async function fetchTeamMeetingRegions(): Promise<TeamRegion[]> {
  const { data } = await teamApi.get<TeamRegion[]>("/meeting-regions");
  return data;
}
