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
| `checkout.html`, `checkout.js`, `pay-result.html` | 결제 페이지·결제 결과 페이지 (키 연동 전까지 추천 결과의 "바로 결제하기" 버튼은 숨김 — `recommend.html`의 `#pay-now`) |
| `pricing.js` | 패키지·추가옵션 가격표 (퀴즈·결제 페이지·결제 서버가 함께 사용) |
| `api/pay/` | 결제 서버 함수 (루시페이먼츠 결제창 요청·결제통보 수신) |
| `script.js`, `style.css` | 메인 페이지 스크립트·스타일 |
| `privacy.html`, `terms.html` | 개인정보처리방침·이용약관 |
| `sitemap.xml`, `robots.txt`, `llms.txt` | 검색엔진·AI 크롤러용 |
| `images/` | 사진 리소스 |

## 결제 (루시페이먼츠)

결제 키는 코드에 넣지 않고 Vercel → Settings → Environment Variables 에 등록합니다.

| 환경변수 | 설명 |
|---|---|
| `LUCY_API_KEY` | 연동 API Key |
| `LUCY_MID` | 가맹점 MID |
| `LUCY_API_BASE` | (선택) 비워 두면 샌드박스 `https://dev.lucypayments.com`. 운영 전환 시 `https://pay.lucypayments.com` |
| `LUCY_NOTI_SECRET` | 결제통보 서명 검증용 비밀키(secret) |

- 키가 없으면 결제 버튼은 결제 없이 카카오톡 예약 안내를 보여 줍니다.
- 루시는 등록된 IP의 요청만 허용합니다. 허용 IP 등록 전에는 결제창 요청이 거부됩니다(결과코드 9991).
- 결제통보 URL로 `https://www.manspick.co.kr/api/pay/notify` 를 루시에 등록합니다.
- 로컬 미리보기(`npm start`)에서는 `api/` 서버 함수가 실행되지 않습니다.
