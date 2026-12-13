# 가족 숙소 아카이브 (family-stay)

겨울방학 평일, 4인 가족 기준으로 찾은 저가 숙소를 **지도에서 한눈에 보고**, 찜·방문 기록·메모를 남기는 웹앱입니다. 구글 시트와 연결하면 여러 기기에서 같은 아카이브를 봅니다.

## 파일

| 파일 | 역할 |
| --- | --- |
| `index.html` | 앱 화면 전체(HTML + CSS + JS) |
| `stays.js` | 기본 숙소 15곳 데이터 |
| `Code.gs` | 구글 시트 연동용 Apps Script (GET `ping`/`list`, POST `upsert`/`bulk`/`delete`) |
| `manifest.webmanifest` | PWA 설치 정보 |
| `sw.js` | 오프라인 앱 껍데기 캐시 |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | 앱 아이콘 |
| `make_icons.py` | 아이콘 생성 스크립트 |

## 쓰는 법

1. `index.html`을 연다. (로컬은 `python3 -m http.server` 같은 HTTP 서버로)
2. 지도 핀을 누르면 아래에 요약 카드가 뜨고, 카드를 누르면 상세가 열립니다.
3. 유형·상태 필터와 가격 정렬로 좁혀 봅니다.
4. 상세에서 ⭐ 찜 / ✅ 다녀옴, 메모를 남깁니다. 오른쪽 위 ＋로 새 숙소를 직접 추가·수정·삭제합니다.
5. 시트를 연결하지 않아도 기본 15곳으로 바로 동작하고, 기록은 그 브라우저에 저장됩니다.

## 구글 시트 연결

1. 비공개 스프레드시트 **`[비공개] 가족 저가 숙소 아카이브`** 를 연다.
2. 확장 프로그램 → Apps Script → `Code.gs`를 붙여넣고 저장.
3. 배포 → 새 배포 → 유형 **웹 앱**, 실행 **나**, 액세스 **모든 사용자** → 배포.
4. 나온 `/exec` 주소를 앱의 **시트 연결**(상단 칩)에 붙여넣고 `연결하고 동기화`.
5. 또는 앱 주소 끝에 `#s=웹앱주소`를 붙여 열면 자동 연결됩니다.
   예: `https://.../family-stay/index.html#s=https://script.google.com/macros/s/AKfy.../exec`

시트의 `stays` 탭은 첫 호출 때 자동으로 만들어지고, 비어 있으면 앱의 기본 15곳을 `bulk`로 채웁니다.

### 시트 열 구성

`id · name · region · type · price · price_text · room · conditions · closed · booking_url · booking_label · address · lat · lng · pros · cons · memo · liked · visited · updated_at`

- `type`: `forest`(자연휴양림) / `hotel`(호텔·리조트) / `cabin`(카라반·한옥)
- `pros`, `cons`: ` | `로 구분한 한 줄 목록
- `liked`, `visited`: TRUE/FALSE

## 지도

- 타일은 **OpenStreetMap 표준 타일**을 밝게 눌러 쓴 것입니다. (CARTO 밝은 지도는 지금 API 키가 필요해 기본값에서 뺐습니다.)
- 타일이 연속으로 실패하면 **Esri Light Gray**로 자동 전환합니다.
- 낮은 줌(8 미만)에서는 가까운 숙소를 숫자 핀으로 묶고, 누르면 확대되며 개별 가격 핀이 나타납니다. 확대하면 15곳이 모두 개별 핀으로 표시됩니다.
- 핀·숫자를 누르면 하단 요약 카드가 뜨고, 카드를 누르면 상세가 열립니다.

## 배포

- 라이브: <https://wjoehasa-eng.github.io/family-stay/>
- `main` 브랜치가 원본입니다. GitHub Pages는 **`gh-pages` 브랜치**를 배포 소스로 씁니다(계정의 다른 앱과 같은 방식).
- 앱 파일을 고치면 `main`에 커밋하고, 같은 내용을 `gh-pages` 브랜치에도 올려야 라이브에 반영됩니다.
- `.test/`, `_research/`, `stays_85.json`(2차 85곳 수집 작업 파일)은 `.gitignore`로 저장소에서 제외합니다.

## 데이터 기준

가격은 **2027-01-19(화)~20(수) 1박, 성인 2 + 만 6세·만 2세(4인)** 조건의 실확인 요금이거나, 자연휴양림 비수기 주중 정가에 다자녀 감면(30%, 영덕은 20%)을 적용한 값입니다. 요금·휴무·예약 오픈일은 바뀔 수 있으니 예약 전에 예약처에서 다시 확인하세요.

좌표는 지도 서비스(Google·Kakao) 지오코딩으로 확인한 실제 위치입니다.

## 보안·개인정보

이 폴더의 파일에는 실명·전화번호·이메일·집 주소 같은 개인정보가 없습니다. 시트 ID와 웹앱 주소는 코드에 넣지 않고 브라우저(localStorage)와 `#s=` 링크로만 전달합니다. 공개 저장소에 올려도 되는 내용만 담았습니다.
