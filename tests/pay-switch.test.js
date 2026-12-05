// 결제사 전환·코밴 연동 테스트: 결제사 서버는 가짜 응답으로 대체 (실제 결제·네트워크 요청 없음)
const path = require('path'), crypto = require('crypto');
const ROOT = process.argv[2] || path.join(__dirname, '..');
const checkout = require(path.join(ROOT, 'api/pay/checkout.js'));
const kret = require(path.join(ROOT, 'api/pay/kovan-return.js'));
const knoti = require(path.join(ROOT, 'api/pay/kovan-notify.js'));
const kovan = require(path.join(ROOT, 'api/_lib/kovan.js'));
const providers = require(path.join(ROOT, 'api/pay/providers.js'));

const call = async (handler, { method = 'POST', body, headers = {} }) => {
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
  await handler({ method, headers: { host: 'www.manspick.co.kr', ...headers }, body }, res);
  return { status: res.statusCode, headers: res.headers, body: res.body ? JSON.parse(res.body) : null };
};
const results = [];
const check = (name, cond, extra) => results.push([cond ? 'PASS' : 'FAIL', name, cond || extra === undefined ? '' : JSON.stringify(extra)]);
const logs = []; const ol = console.log, oe = console.error; console.log = (...a) => logs.push(a); console.error = (...a) => logs.push(a);

(async () => {
  const KEY = '0123456789abcdef0123456789abcdef';
  const good = { pkg: 'hybrid', 'clothes-rental': '2', addons: ['hair'], name: '테스트', tel: '010-1234-5678', mobile: false };
  for (const k of ['LUCY_API_KEY', 'LUCY_MID', 'LUCY_API_BASE', 'KOVAN_API_KEY', 'KOVAN_MID', 'KOVAN_PAY_URL', 'PAY_PROVIDER']) delete process.env[k];
  let calls = [];
  const mockFetch = (map) => { global.fetch = async (url, opt) => { calls.push(url); const p = new URL(url).pathname; if (map === 'down') throw new Error('network'); return { status: 200, json: async () => map[p] }; }; };
  const lucyOk = { '/api/pay/ready': { resultCode: '0000', token: 'TKN' }, '/api/pay/checkout': { resultCode: '0000', paymentUrl: 'https://pay.lucypayments.com/card/abc' } };
  const setLucy = () => { process.env.LUCY_API_KEY = 'lucy-key'; process.env.LUCY_MID = 'lucymid'; };
  const setKovan = () => { process.env.KOVAN_API_KEY = KEY; process.env.KOVAN_MID = 'M20161206113241'; process.env.KOVAN_PAY_URL = 'https://epay.example.com/'; };

  // 0) 해시: 코밴 문서의 예시값과 일치하는지
  check('해시가 문서 예시와 일치', kovan.hash('ORDER12345201706051322385000', KEY) === 'I7wqc3ym9BUpRIXm1AyuxQXb+uC5H2X4R4zx6OrNEhY=');

  // 1) 둘 다 없음
  let r = await call(checkout, { body: good });
  check('둘 다 미등록 → NOT_CONFIGURED', r.status === 503 && r.body.code === 'NOT_CONFIGURED' && r.body.alternative === false, r);
  r = await call(providers, { method: 'GET' });
  check('버튼: 설정 없음(기본) → 키가 없어도 루시·코밴 버튼', JSON.stringify(r.body.buttons) === '["lucy","kovan"]', r.body);

  // 2) 루시만 등록 → 루시
  setLucy(); mockFetch(lucyOk);
  r = await call(checkout, { body: good });
  check('루시만 등록 → 루시 결제창 주소', r.status === 200 && r.body.provider === 'lucy' && !!r.body.paymentUrl && !r.body.form, r.body);

  // 3) 둘 다 등록, 기본값 → 루시가 주
  setKovan(); calls = [];
  r = await call(checkout, { body: good });
  check('둘 다 등록(기본) → 루시가 주', r.body.provider === 'lucy' && calls.length === 2, r.body);

  // 4) 루시 장애 → 코밴으로 자동 전환
  mockFetch('down');
  r = await call(checkout, { body: good });
  check('루시 장애 → 코밴으로 자동 전환', r.status === 200 && r.body.provider === 'kovan' && !!r.body.form, r.body);
  mockFetch({ '/api/pay/ready': { resultCode: '9991' } });
  r = await call(checkout, { body: good });
  check('루시 인증 오류 → 코밴으로 자동 전환', r.status === 200 && r.body.provider === 'kovan', r.body);

  // 5) PAY_PROVIDER=kovan → 코밴이 주, 루시 호출 없음
  process.env.PAY_PROVIDER = 'kovan'; mockFetch(lucyOk); calls = [];
  r = await call(checkout, { body: good });
  const f = (r.body.form || {}).fields || {};
  check('PAY_PROVIDER=kovan → 코밴, 루시 호출 없음', r.body.provider === 'kovan' && calls.length === 0, [r.body.provider, calls]);
  check('PC 결제창 주소', r.body.form.action === 'https://epay.example.com/paypage/common/mainFrame.pay', r.body.form.action);
  check('주문번호: 영문·숫자 20자 이내', /^[A-Z0-9]{1,20}$/.test(f.orderno) && f.orderno === r.body.orderNo, f.orderno);
  check('금액은 서버 계산(280000)', f.buyReqamt === '280000' && r.body.amount === 280000, f.buyReqamt);
  check('checkHash = HMAC(주문번호+일자+시간+금액)', f.checkHash === crypto.createHmac('sha256', KEY).update(f.orderno + f.orderdt + f.ordertm + f.buyReqamt).digest('base64'));
  check('일자 8자리·시간 6자리', /^\d{8}$/.test(f.orderdt) && /^\d{6}$/.test(f.ordertm), [f.orderdt, f.ordertm]);
  check('필수 항목 포함', ['mid', 'rUrl', 'rMethod', 'payGroup', 'payType', 'buyItemnm', 'buyReqamt', 'buyItemcd', 'buyernm', 'orderno', 'orderdt', 'ordertm', 'checkHash'].every((k) => f[k]), f);
  check('결과 수신 주소', f.rUrl === 'https://www.manspick.co.kr/api/pay/kovan-return' && f.rMethod === 'POST', f.rUrl);
  check('예약 필드는 영문·숫자만, 주문 구성으로 복원', /^[0-9a-f]+$/.test(f.reserved01) && kovan.decodeCode(f.reserved01) === 'hybrid|2|0|hair', f.reserved01);
  check('응답에 API Key 없음', !JSON.stringify(r.body).includes(KEY));
  check('연락처는 코밴으로 보내지 않음', !JSON.stringify(f).includes('01012345678'));
  r = await call(checkout, { body: { ...good, mobile: true } });
  check('모바일 결제창 주소', r.body.form.action === 'https://epay.example.com/mobilepage/common/mainFrame.pay', r.body.form.action);
  r = await call(checkout, { body: { ...good, amount: 1, 'clothes-rental': 99 } });
  check('조작된 금액·수량 무시', r.body.form.fields.buyReqamt === '280000');
  r = await call(checkout, { body: { ...good, pkg: 'zzz' } });
  check('없는 패키지 400', r.status === 400 && r.body.code === 'INVALID_ORDER');

  // 6) 코밴이 주인데 코밴 키가 없으면 루시로
  delete process.env.KOVAN_PAY_URL;
  r = await call(checkout, { body: good });
  check('코밴 주소 미등록 → 루시 사용', r.body.provider === 'lucy', r.body);
  setKovan();
  process.env.KOVAN_PAY_URL = 'http://insecure.example.com';
  r = await call(checkout, { body: good });
  check('https가 아닌 코밴 주소는 미등록 취급', r.body.provider === 'lucy', r.body);
  setKovan();

  // 7) 결제 결과 수신 (rUrl)
  const res0 = { RESULT_CODE: 'EC0000', RESULT_MSG: '성공', PAY_METHOD: 'CC', TID: '210728130414390', ORDERNO: 'MP20261204ABCD1234', RESERVED01: kovan.encodeCode('hybrid|2|0|hair'), APPROAMT: '280000', CARD_NO: '489016**********' };
  const sign = (p) => ({ ...p, CHECK_HASH: kovan.hash(p.RESULT_CODE + p.TID + p.ORDERNO, KEY) });
  r = await call(kret, { body: sign(res0) });
  check('결과: 성공 → 결과 페이지(성공)로 이동', r.status === 303 && r.headers.Location === '/pay-result.html?result=success&orderNo=MP20261204ABCD1234', r.headers);
  r = await call(kret, { body: new URLSearchParams(sign(res0)).toString() });
  check('결과: 폼 형식 본문도 처리', r.status === 303 && r.headers.Location.includes('result=success'), r.headers);
  r = await call(kret, { body: { ...sign(res0), TID: '999999999999999' } });
  check('결과: 해시 불일치 → 실패 표시', r.headers.Location.includes('result=fail'), r.headers);
  r = await call(kret, { body: sign({ ...res0, APPROAMT: '1000' }) });
  check('결과: 승인 금액이 주문과 다르면 실패 표시', r.headers.Location.includes('result=fail'), r.headers);
  r = await call(kret, { body: sign({ ...res0, RESULT_CODE: 'EC9999' }) });
  check('결과: 실패 코드 → 실패 표시', r.headers.Location.includes('result=fail'), r.headers);
  r = await call(kret, { body: { ...res0, CHECK_HASH: 'null' } });
  check('결과: 해시 없는 결제수단은 결과코드로 표시', r.headers.Location.includes('result=success'), r.headers);
  r = await call(kret, { body: { ...sign(res0), ORDERNO: '"><script>' } });
  check('결과: 주문번호 특수문자 제거', !/[<>"]/.test(r.headers.Location), r.headers);
  r = await call(kret, { method: 'GET' });
  check('결과: GET은 실패 페이지로', r.status === 303 && r.headers.Location === '/pay-result.html?result=fail', r.headers);

  // 8) 결제통보
  r = await call(knoti, { body: sign({ ...res0, PAY_GROUP: 'GEP' }) });
  check('통보: 올바른 해시 200', r.status === 200, r);
  r = await call(knoti, { body: { ...sign(res0), ORDERNO: 'OTHER' } });
  check('통보: 해시 불일치 401', r.status === 401, r);
  r = await call(knoti, { body: { ...res0, CHECK_HASH: null } });
  check('통보: 해시 없는 결제수단은 수신', r.status === 200, r);
  r = await call(knoti, { body: { RESULT_CODE: 'EC0000', TID: '1', ORG_TID: '210728130414390', CANCEL_AMT: '280000', MID: 'OTHERMID0000000' } });
  check('통보: 다른 상점 ID 403', r.status === 403, r);
  r = await call(knoti, { body: { result_code: 'EC0000', tid: '1', mid: 'M20161206113241', order_no: 'X1' } });
  check('통보: 소문자 필드도 처리', r.status === 200, r);
  r = await call(knoti, { method: 'GET' });
  check('통보: GET은 405', r.status === 405);

  // 9) 결제사별 버튼 (PAY_PROVIDER=both)
  setLucy(); setKovan(); mockFetch(lucyOk);
  process.env.PAY_PROVIDER = 'kovan';
  r = await call(providers, { method: 'GET' });
  check('버튼: 한 곳만 쓰는 방식이면 기본 버튼 1개', r.status === 200 && r.body.ok && r.body.buttons.length === 0, r.body);
  calls = [];
  r = await call(checkout, { body: { ...good, provider: 'lucy' } });
  check('한 곳만 쓰는 방식에서는 결제사 지정을 무시', r.body.provider === 'kovan' && calls.length === 0, r.body);
  process.env.PAY_PROVIDER = 'both';
  r = await call(providers, { method: 'GET' });
  check('버튼: both → 루시·코밴 버튼', JSON.stringify(r.body.buttons) === '["lucy","kovan"]', r.body);
  check('버튼: 둘 다 키가 있으면 둘 다 준비됨', JSON.stringify(r.body.ready) === '["lucy","kovan"]', r.body);
  check('버튼: 응답에 키 없음', !JSON.stringify(r.body).includes(KEY) && !JSON.stringify(r.body).includes('lucy-key'));
  r = await call(providers, { method: 'POST' });
  check('버튼: POST는 405', r.status === 405);
  calls = [];
  r = await call(checkout, { body: { ...good, provider: 'kovan' } });
  check('both: 코밴 버튼 → 코밴, 루시 호출 없음', r.status === 200 && r.body.provider === 'kovan' && !!r.body.form && calls.length === 0, r.body);
  r = await call(checkout, { body: { ...good, provider: 'lucy' } });
  check('both: 루시 버튼 → 루시', r.status === 200 && r.body.provider === 'lucy' && !!r.body.paymentUrl, r.body);
  r = await call(checkout, { body: good });
  check('both: 결제사 지정 없으면 루시가 주', r.body.provider === 'lucy', r.body);
  r = await call(checkout, { body: { ...good, provider: 'zzz' } });
  check('both: 모르는 결제사 이름은 무시', r.status === 200 && r.body.provider === 'lucy', r.body);
  mockFetch('down');
  r = await call(checkout, { body: { ...good, provider: 'lucy' } });
  check('both: 루시 버튼인데 루시 장애 → 코밴으로 넘기지 않고 오류', r.status === 502 && r.body.code === 'LUCY_UNREACHABLE', r.body);
  delete process.env.KOVAN_API_KEY; mockFetch(lucyOk);
  r = await call(providers, { method: 'GET' });
  check('버튼: both면 코밴 키가 없어도 버튼 2개', JSON.stringify(r.body.buttons) === '["lucy","kovan"]', r.body);
  check('버튼: 준비된 결제사는 루시만', JSON.stringify(r.body.ready) === '["lucy"]', r.body);
  r = await call(checkout, { body: { ...good, provider: 'kovan' } });
  check('both: 키 없는 코밴 버튼 → NOT_CONFIGURED + 다른 결제사 안내', r.status === 503 && r.body.code === 'NOT_CONFIGURED' && r.body.alternative === true, r.body);
  r = await call(checkout, { body: { ...good, provider: 'lucy' } });
  check('both: 코밴 키가 없어도 루시 버튼은 정상', r.status === 200 && r.body.provider === 'lucy', r.body);
  delete process.env.PAY_PROVIDER;
  r = await call(checkout, { body: { ...good, provider: 'kovan' } });
  check('설정 없음(기본=both): 키 없는 코밴 버튼 → 루시로 넘기지 않음', r.status === 503 && r.body.code === 'NOT_CONFIGURED', r.body);
  process.env.PAY_PROVIDER = 'lucy';
  r = await call(providers, { method: 'GET' });
  check('버튼: PAY_PROVIDER=lucy → 기본 버튼 1개', r.body.buttons.length === 0, r.body);
  setKovan();

  console.log = ol; console.error = oe;
  check('로그에 이름·카드번호 없음', !JSON.stringify(logs).includes('테스트') && !JSON.stringify(logs).includes('489016'));
  results.forEach((x) => console.log(x.join('  ')));
  console.log(`\n${results.filter((x) => x[0] === 'PASS').length}/${results.length} passed`);
  process.exit(results.some((x) => x[0] === 'FAIL') ? 1 : 0);
})();
