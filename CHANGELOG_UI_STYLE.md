# ER Root Manager Frontend UI Style 적용 메모

Claude 목업의 다크 게임 툴 UI 스타일을 현재 프론트 프로젝트에 맞춰 적용한 버전입니다.

## 수정/추가 파일

- `src/main.tsx`
  - `index.css`, `styles/er-theme.css` 전역 import 추가
- `src/styles/er-theme.css`
  - ER Root Manager 전용 다크 테마 CSS 추가
- `src/components/layout/AppShell.tsx`
  - 상단 네비게이션/브랜드 쉘 추가
- `src/App.tsx`
  - AppShell 적용
  - 홈/루트 제작/캐릭터 DB/코발트 페이지 라우팅 유지
- `src/pages/MainPage.tsx`
  - 메인 히어로 + 메뉴 카드형 UI 적용
- `src/components/MenuCard.tsx`
  - 다크 카드 디자인 적용
- `src/pages/LumiaRootMakePage.tsx`
  - 서버 캐릭터 목록 기반 실험체 선택 UI 적용
  - 검색/무기군 필터/선택 요약 패널 추가
- `src/components/CharacterGrid.tsx`
  - 캐릭터 카드 스타일 적용
- `src/pages/CharacterDBPage.tsx`
  - 검색/카드형 DB 목록 UI 적용
- `src/components/CharacterDBGrid.tsx`
  - 캐릭터 DB 카드 스타일 적용
- `src/pages/CharacterDBDetailPage.tsx`
  - 상세 능력치/무기 숙련도 카드 UI 적용
- `src/api/charApi.ts`
  - UI에서 사용할 수 있도록 `charKorName`, `weaponTypes`를 optional 필드로 추가

## 확인 내용

- `npx tsc -b` 타입 체크 통과
- Vite build는 업로드된 `node_modules` 안의 Rollup optional native package가 누락되어 컨테이너에서는 실행 불가
  - 로컬에서는 `node_modules` 삭제 후 `npm install`, `npm run build`로 확인 권장

## 적용 방법

기존 프론트 프로젝트에 이 압축의 파일을 덮어쓴 뒤 아래 순서로 확인하세요.

```powershell
cd "C:\Users\kiyel\Desktop\ER Root Manager\Frontend_React_2ndClone"
Remove-Item -Recurse -Force node_modules
npm install
npm run dev
npm run build
```
