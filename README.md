# 맨즈픽 MANSPICK 웹사이트

빌드 과정 없는 정적 사이트입니다 (HTML + Tailwind CDN + 바닐라 JS).

## 로컬에서 미리 보기

필요한 것: [Node.js](https://nodejs.org) 18 이상

```bash
npm install   # 처음 한 번만
npm start     # 브라우저가 자동으로 열림 → http://localhost:8080
```

- 파일을 저장하면 브라우저가 **자동 새로고침**됩니다.
- 브라우저 자동 열기 없이 서버만 띄우려면 `npm run dev`
- 종료: 터미널에서 `Ctrl + C`
- 같은 와이파이의 휴대폰에서 확인: `http://<내 PC IP>:8080`

> `index.html`을 더블클릭으로 직접 열면 `/images/...` 같은 경로가 깨질 수 있으니 꼭 서버로 여세요.

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 메인 랜딩 페이지 |
| `recommend.html`, `recommend.js` | 맞춤 패키지 추천 퀴즈 |
| `checkout.html`, `checkout.js`, `pay-result.html`, `pay-preparing.html` | 결제 페이지·결제 결과 페이지·결제사 준비 중 안내 창 (추천 결과 하단 "이 구성으로 상담하기" 아래의 "바로 결제하기" 버튼 — `recommend.html`의 `#pay-now`) |
| `pricing.js` | 패키지·추가옵션 가격표 (퀴즈·결제 페이지·결제 서버가 함께 사용) |
| `api/pay/` | 결제 서버 함수 (결제창 요청, 결제사별 결과·통보 수신) |
| `api/_lib/` | 결제사별 연동 코드 (루시페이먼츠·코밴) |
| `tests/` | 결제 서버 함수 테스트 (배포 제외) |
| `script.js`, `style.css` | 메인 페이지 스크립트·스타일 |
| `privacy.html`, `terms.html` | 개인정보처리방침·이용약관 |
| `sitemap.xml`, `robots.txt`, `llms.txt` | 검색엔진·AI 크롤러용 |
| `images/` | 사진 리소스 |

## 결제 (루시페이먼츠 · 코밴)

결제사는 두 곳을 붙일 수 있고, 어떻게 보여 줄지는 `PAY_PROVIDER` 값으로 정합니다. 값을 바꾼 뒤에는 다시 배포(Redeploy)합니다.

| `PAY_PROVIDER` | 결제 페이지 | 동작 |
| --- | --- | --- |
| `both` (기본값) | 결제 버튼 2개 ("루시페이먼츠로 결제하기" + "코밴(KOVAN)으로 결제하기") | 고객이 누른 결제사로만 결제창을 엽니다. 심사·승인 기간용 |
| `kovan` | 결제 버튼 1개 | 코밴이 주 결제사, 루시는 예비 |
| `lucy` | 결제 버튼 1개 | 루시가 주 결제사, 코밴은 예비 |

- 버튼이 2개일 때는 키가 아직 없는 결제사의 버튼도 보입니다. 누르면 결제창 대신 "준비 중" 안내 창(`pay-preparing.html`)이 열립니다. 결제는 일어나지 않습니다.
- 버튼이 1개일 때는 주 결제사가 결제창 요청 단계에서 실패하면(서버 장애·인증 오류) 예비 결제사로 자동 전환합니다. 한 곳만 쓰려면 다른 결제사의 키를 지웁니다.
- 키가 둘 다 없으면 결제 대신 카카오톡 예약 안내를 보여 줍니다.

결제 키는 코드에 넣지 않고 Vercel → Environment Variables 에 등록합니다.

| 이름 | 값 |
|------|-----|
| `PAY_PROVIDER` | (선택) 결제사 노출 방식. `both`(기본값) · `kovan` · `lucy` — 위 표 참고 |
| `LUCY_API_KEY` | 루시 연동 API Key |
| `LUCY_MID` | 루시 가맹점 MID |
| `LUCY_API_BASE` | (선택) 비워 두면 샌드박스 `https://dev.lucypayments.com`. 운영은 `https://pay.lucypayments.com` |
| `LUCY_NOTI_SECRET` | (선택) 루시 결제통보 서명 검증용 비밀키(secret) |
| `KOVAN_API_KEY` | 코밴 상점 API Key (32자리) |
| `KOVAN_MID` | 코밴 상점 ID |
| `KOVAN_PAY_URL` | 코밴 결제 서버 주소 (담당자가 따로 전달, `https://`로 시작) |
| `KOVAN_PAY_GROUP`, `KOVAN_PAY_TYPE` | (선택) 코밴 결제 그룹·수단. 기본값 `TOT`(통합결제창)·`CC` |

결제사에 등록할 주소

| 결제사 | 항목 | 주소 |
|--------|------|------|
| 루시 | 결제통보(callback) URL | `https://www.manspick.co.kr/api/pay/notify` |
| 코밴 | Notify URL | `https://www.manspick.co.kr/api/pay/kovan-notify` |

- 루시 결과코드 9991은 API Key 오류, 키와 서버(테스트/운영) 불일치, 허용 IP 미등록 중 하나입니다.
- 코밴 결제 결과는 `/api/pay/kovan-return` 으로 돌아옵니다(결제 요청 때 함께 보내므로 따로 등록하지 않음).
- 주문 저장소(DB)는 없습니다. 결제 내역은 각 결제사 관리자 화면과 Vercel 로그에서 확인합니다.
- 서버 함수 테스트: `npm test` (결제사 서버는 가짜 응답으로 대체, 실제 결제 없음). `tests/`는 배포에서 제외됩니다.
- 로컬 미리보기(`npm start`)에서는 `api/` 서버 함수가 실행되지 않습니다.
