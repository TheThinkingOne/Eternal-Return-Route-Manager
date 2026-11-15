# Route Maker UI API 연결 변경사항

## 추가 파일
- `src/api/routeMakerApi.ts`
  - `/api/root-maker/characters`
  - `/api/root-maker/item-options`
  - `/api/root-maker/routes`
  - 백엔드 Route DTO 기준 타입 정의 추가

## 수정 파일
- `src/pages/LumiaRootMakePage.tsx`
  - 루트 제작용 캐릭터 조회 API 연결
  - 캐릭터/무기군 선택 시 영웅 장비 후보 API 호출
  - 무기/옷/머리/팔/다리 선택 UI 추가
  - `onlyTwoRegionOneDeliveryOrLess` 체크박스 추가
  - 루트 제작 POST 요청 연결
  - 루트 후보, 배달 아이템, 마지막 지역 채집/야생동물/크레딧 정보 표시

- `src/styles/er-theme.css`
  - 루트 제작 아이템 카드, 결과 카드, 루트 노드, 채집/야생동물 정보 스타일 추가

## 주의
- `selectedLateGameItemCodes`는 현재 빈 배열로 전송합니다. 후반 아이템 선택 UI는 다음 단계에서 별도 구현 예정입니다.
- `requiredMaterialCounts`는 백엔드가 현재 itemCode/count만 내려주므로 프론트에서는 코드와 수량으로 표시합니다. 재료명까지 표시하려면 백엔드 응답 DTO에 이름 필드를 추가하는 편이 좋습니다.
