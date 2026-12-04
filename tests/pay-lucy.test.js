// 루시페이먼츠 결제 서버 함수 테스트: 루시 서버는 가짜 응답으로 대체 (실제 결제·네트워크 요청 없음)
const path = require('path'), crypto = require('crypto');
const ROOT = process.argv[2] || path.join(__dirname, '..');
const checkout = require(path.join(ROOT, 'api/pay/checkout.js'));
const notify = require(path.join(ROOT, 'api/pay/notify.js'));

const call = async (handler, { method = 'POST', body, headers = {} }) => {
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
  await handler({ method, headers: { host: 'www.manspick.co.kr', ...headers }, body }, res);
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
};
const results = [];
const check = (name, cond, extra) => results.push([cond ? 'PASS' : 'FAIL', name, cond || extra === undefined ? '' : JSON.stringify(extra)]);
const logs = []; const ol = console.log, oe = console.error; console.log = (...a) => logs.push(a); console.error = (...a) => logs.push(a);

(async () => {
  const good = { pkg: 'hybrid', 'clothes-rental': '2', addons: ['hair'], name: '테스트', tel: '010-1234-5678', mobile: true };
  for (const k of ['LUCY_API_KEY', 'LUCY_MID', 'LUCY_API_BASE', 'LUCY_NOTI_SECRET', 'KOVAN_API_KEY', 'KOVAN_MID', 'KOVAN_PAY_URL', 'PAY_PROVIDER']) delete process.env[k];

  // 1) 키 없음 → 503 NOT_CONFIGURED
  let r = await call(checkout, { body: good });
  check('키 없으면 NOT_CONFIGURED', r.status === 503 && r.body.code === 'NOT_CONFIGURED', r);

  process.env.LUCY_API_KEY = 'test-key'; process.env.LUCY_MID = 'lucytestmid';
  let calls = [];
  const mockFetch = (map) => { global.fetch = async (url, opt) => { calls.push({ url, headers: opt.headers, body: JSON.parse(opt.body) }); const p = new URL(url).pathname; return { status: 200, json: async () => map[p] }; }; };

  // 2) 정상 흐름
  mockFetch({ '/api/pay/ready': { resultCode: '0000', token: 'TKN' }, '/api/pay/checkout': { resultCode: '0000', paymentUrl: 'https://dev.lucypayments.com/card/abc', expiresIn: 1800 } });
  r = await call(checkout, { body: good });
  const c = calls[1] || {};
  check('정상: paymentUrl 반환', r.status === 200 && r.body.paymentUrl === 'https://dev.lucypayments.com/card/abc', r.body);
  check('기본은 샌드박스 도메인', calls[0].url === 'https://dev.lucypayments.com/api/pay/ready');
  check('TOKEN·Authorization 헤더', c.headers.TOKEN === 'TKN' && c.headers.Authorization === 'Bearer test-key');
  check('금액은 서버 계산(280000)', c.body.amount === '280000', c.body.amount);
  check('상품명·주문번호·모바일 유형', c.body.productName === '맨즈픽 HYBRID 패키지 외 2건' && /^MP\d{8}-[A-Z0-9]+$/.test(c.body.orderNo) && c.body.type === 'M', [c.body.productName, c.body.orderNo, c.body.type]);
  check('연락처는 숫자만', c.body.customerPhone === '01012345678');
  check('성공 URL', c.body.successUrl === `https://www.manspick.co.kr/pay-result.html?result=success&orderNo=${c.body.orderNo}`, c.body.successUrl);
  check('주문 구성 코드', c.body.reservedIndex === 'hybrid|2|0|hair', c.body.reservedIndex);
  check('응답에 API Key 없음', !JSON.stringify(r.body).includes('test-key'));
  process.env.LUCY_API_BASE = 'https://pay.lucypayments.com/'; calls = [];
  r = await call(checkout, { body: good });
  check('운영 주소 지정 시 운영 서버로 요청', calls[0].url === 'https://pay.lucypayments.com/api/pay/ready', calls[0].url);
  delete process.env.LUCY_API_BASE;

  // 3) 금액 조작 시도: 클라이언트가 amount를 보내도 무시
  calls = [];
  r = await call(checkout, { body: { ...good, amount: 1, 'clothes-rental': 99 } });
  check('조작된 금액·수량 무시', calls[1].body.amount === '280000', calls[1].body.amount);

  // 4) 잘못된 입력
  r = await call(checkout, { body: { ...good, pkg: 'zzz' } }); check('없는 패키지 400', r.status === 400 && r.body.code === 'INVALID_ORDER');
  r = await call(checkout, { body: { ...good, tel: '123' } }); check('연락처 오류 400', r.status === 400 && r.body.code === 'INVALID_BUYER');
  r = await call(checkout, { method: 'GET' }); check('GET은 405', r.status === 405);

  // 5) 허용되지 않은 호스트 → 기본 도메인으로
  calls = [];
  r = await call(checkout, { body: good, headers: { host: 'evil.example.com' } });
  check('이상한 호스트는 기본 도메인', calls[1].body.successUrl.startsWith('https://www.manspick.co.kr/'), calls[1].body.successUrl);

  // 6) 루시 인증 실패(허용 IP 등) → 502 LUCY_AUTH
  mockFetch({ '/api/pay/ready': { resultCode: '9991', resultMsg: 'API Key 오류' } });
  r = await call(checkout, { body: good });
  check('9991 → LUCY_AUTH', r.status === 502 && r.body.code === 'LUCY_AUTH', r.body);
  mockFetch({ '/api/pay/ready': { resultCode: '0000', token: 'TKN' }, '/api/pay/checkout': { resultCode: '1234' } });
  r = await call(checkout, { body: good });
  check('결제창 발급 실패 → LUCY_CHECKOUT', r.status === 502 && r.body.code === 'LUCY_CHECKOUT' && r.body.resultCode === '1234', r.body);
  global.fetch = async () => { throw new Error('network'); };
  r = await call(checkout, { body: good });
  check('네트워크 오류 → LUCY_UNREACHABLE', r.status === 502 && r.body.code === 'LUCY_UNREACHABLE', r.body);

  // 7) 결제통보 서명 검증
  const secret = 'noti-secret';
  const noti = { mid: 'lucytestmid', order_no: 'MP20261130-ABCD1234', pay_method: 'AUTH', status: 'APPROVED', tid: 'T2026', auth_no: '12345678', approve_amount: 280000, approve_date: '20261130', reserved_index_1: 'hybrid|2|0|hair', user_name: '테스트' };
  const sign = (target) => crypto.createHmac('sha256', secret).update(target, 'utf8').digest('hex');
  noti.signature = sign('lucytestmid|T2026|12345678|280000|20261130');
  process.env.LUCY_NOTI_SECRET = secret;
  r = await call(notify, { body: noti }); check('통보: 올바른 서명 200', r.status === 200, r);
  r = await call(notify, { body: JSON.stringify(noti) }); check('통보: 문자열 본문도 처리', r.status === 200, r);
  r = await call(notify, { body: { ...noti, approve_amount: 1 } }); check('통보: 금액 변조 시 서명 거부 401', r.status === 401);
  r = await call(notify, { body: { ...noti, signature: undefined } }); check('통보: 서명 없으면 401', r.status === 401);
  r = await call(notify, { body: { ...noti, mid: 'other' } }); check('통보: 다른 MID 403', r.status === 403);
  const cancel = { ...noti, status: 'CANCELED', cancel_amount: 280000, cancel_date: '20261201' };
  cancel.signature = sign('lucytestmid|T2026|12345678|280000|20261201');
  r = await call(notify, { body: cancel }); check('통보: 취소 서명 200', r.status === 200);
  delete process.env.LUCY_NOTI_SECRET;
  r = await call(notify, { body: { ...noti, signature: undefined } }); check('통보: 비밀키 미설정 시 수신(미검증)', r.status === 200);

  console.log = ol; console.error = oe;
  check('로그에 이름 없음', !JSON.stringify(logs).includes('테스트'));
  results.forEach((x) => console.log(x.join('  ')));
  console.log(`\n${results.filter((x) => x[0] === 'PASS').length}/${results.length} passed`);
  process.exit(results.some((x) => x[0] === 'FAIL') ? 1 : 0);
})();
