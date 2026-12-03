# AURORA COFFEE — Landing Page

대형 카페 프랜차이즈를 위한 원페이지 랜딩 사이트입니다.
빌드 도구 없이 `index.html`을 열면 바로 동작합니다.

![stack](https://img.shields.io/badge/HTML-CSS-JS-e8a86b) ![three](https://img.shields.io/badge/Three.js-r128-000000)

## 미리보기

```bash
# 아무 정적 서버나 사용하면 됩니다
python -m http.server 8080
# → http://localhost:8080
```

## 주요 특징

**스크롤 인터랙티브 3D (Three.js)**
- 세라믹 컵 · 포트필터 · 두 줄의 에스프레소 샷 · 크레마 표면을 실시간 렌더링
- 상승하는 스팀 16겹 + 향미 입자 300개, 임팩트 지점 크레마 블룸/잔물결
- ACES 필름릭 톤매핑, 따뜻한 키/림/필 라이트 밸런싱
- 마우스 패럴랙스, 스크롤 시 페이드, WebGL 미지원 시 CSS 폴백

**섹션**
- Hero — 추출 텔레메트리 HUD(92°C · 18g IN / 36g OUT), 원두 칩, 지표
- Story — 선별 · 로스팅 · 추출 3단계, 스티키 비주얼 + 진행 링
- Menu — 5개 카테고리 탭, 16개 메뉴, 실시간 필터/카운트
- Space — 공간 갤러리 + 특징 4종
- Membership — 월간/연간 토글 연동 3단 요금제
- Locations — 3개 지점 카드
- CTA / Footer

**디테일**
- 프리로더, 커스텀 커서, 스크롤 진행바, 필름 그레인, 마퀴
- 카운트업 통계, 카드 3D 틸트, 스크롤 리빌
- 반응형(1120/960/640px), 모바일 메뉴, `prefers-reduced-motion` 대응

## 파일 구조

```
index.html            마크업 (전체 섹션)
styles.css            디자인 시스템 · 반응형
app.js                인터랙션 (로더/필터/토글/리빌/틸트) + SW 등록
scene.js              Three.js 추출 씬
manifest.webmanifest  PWA 매니페스트
sw.js                 오프라인 서비스 워커
vercel.json           Vercel 정적 배포 설정 (빌드 없음)
assets/fonts/         Pretendard · Manrope · Instrument Serif (로컬 woff2)
assets/img/           메뉴/공간 이미지 22장 (로컬 JPEG)
assets/icons/         PWA 아이콘 (192/512/maskable/apple)
vendor/               Three.js r128 (로컬)
```

## PWA (설치 · 오프라인)

- `manifest.webmanifest` + `sw.js` + 아이콘으로 **설치형 앱**처럼 동작합니다.
- Android/Chrome: 주소창의 설치 아이콘 또는 메뉴 → "앱 설치"
- iOS/Safari: 공유 → "홈 화면에 추가"
- 첫 방문 후 앱 셸·폰트·이미지(약 7MB)가 캐시되어 **오프라인에서도 전체 페이지가 열립니다.**
- 서비스 워커는 HTTPS(또는 localhost)에서만 동작합니다.
- 배포 후 파일을 수정했다면 `sw.js`의 `VERSION`을 올려 주세요 (`aurora-v1` → `aurora-v2`).

## Vercel 배포

저장소를 Vercel에 연결하면 **빌드 단계 없이** 정적 파일 그대로 배포됩니다.

1. [vercel.com/new](https://vercel.com/new) → `aurora-cafe` 저장소 Import
2. Framework Preset: **Other**
3. Build Command / Output Directory: **비움** (루트 그대로)
4. Deploy → `https://aurora-cafe-xxxx.vercel.app`

CLI를 쓴다면 저장소 루트에서:

```bash
vercel --prod
```

**비용**: 서버 함수·DB·이미지 최적화·분석을 쓰지 않는 순수 정적 사이트라 **Hobby(무료) 플랜**으로 충분합니다.
카드 등록 없이 배포되며, 무료 한도(대역폭 100GB/월)를 넘으면 과금 대신 프로젝트가 일시 정지됩니다.
`vercel.json`에 캐시·보안 헤더와 `sw.js` 무캐시 설정이 들어 있습니다.


## 참고

- **외부 의존성 0** — 폰트, 이미지, Three.js를 모두 저장소 안에 포함했습니다.
  인터넷이 없어도, CDN이 막혀도 동일하게 동작합니다.
- 모든 파일이 상대 경로로 연결되어 있어 `file://`로 `index.html`을 열어도 됩니다.
  (다만 로컬 서버 사용을 권장합니다. 서비스 워커는 `file://`에서 동작하지 않습니다.)
- Pretendard는 dynamic-subset(92개 조각) 방식이라, 브라우저가 실제로 쓰인 글자 조각만 내려받습니다.


