/* 결제창 요청 (Vercel 서버 함수) — POST /api/pay/checkout
 *
 * 화면에서 고른 구성을 받아 금액을 서버에서 다시 계산한 뒤,
 * 루시페이먼츠에 TOKEN 발급 → 통합결제창 URL 발급을 요청해 paymentUrl을 돌려준다.
 * API Key는 서버 환경변수에만 두고 브라우저로 내려보내지 않는다.
 *
 * 환경변수 (Vercel → Settings → Environment Variables)
 *   LUCY_API_KEY   연동 API Key
 *   LUCY_MID       가맹점 MID
 *   LUCY_API_BASE  (선택) 기본값은 샌드박스 https://dev.lucypayments.com
 *                  운영 전환 시 https://pay.lucypayments.com
 */
const { buildOrder } = require('../../pricing.js');

const SANDBOX_BASE = 'https://dev.lucypayments.com';
const ALLOWED_HOST = /^(www\.)?manspick\.co\.kr$|^manspick-site[a-z0-9-]*\.vercel\.app$|^localhost(:\d+)?$/;

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
};

const lucyPost = async (base, path, headers, body) => {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  let data = null;
  try { data = await r.json(); } catch (e) { /* JSON이 아닌 응답 */ }
  return { status: r.status, data };
};

const newOrderNo = () => {
  const d = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, ''); // KST 날짜
  return `MP${d}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
  }

  const apiKey = (process.env.LUCY_API_KEY || '').trim();
  const mid = (process.env.LUCY_MID || '').trim();
  if (!apiKey || !mid) return json(res, 503, { ok: false, code: 'NOT_CONFIGURED' });
  const base = (process.env.LUCY_API_BASE || SANDBOX_BASE).trim().replace(/\/+$/, '');

  let input;
  try { input = await readBody(req); } catch (e) { return json(res, 400, { ok: false, code: 'BAD_REQUEST' }); }

  const order = buildOrder(input || {});
  if (!order) return json(res, 400, { ok: false, code: 'INVALID_ORDER', message: '주문 구성을 확인할 수 없습니다.' });

  const name = String(input.name || '').trim().slice(0, 30);
  const tel = String(input.tel || '').replace(/\D/g, '').slice(0, 11);
  if (!name || tel.length < 10) return json(res, 400, { ok: false, code: 'INVALID_BUYER', message: '이름과 연락처를 확인해 주세요.' });

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const origin = ALLOWED_HOST.test(host) ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : 'https://www.manspick.co.kr';
  const orderNo = newOrderNo();

  try {
    // 1) TOKEN 발급
    const ready = await lucyPost(base, '/api/pay/ready', { Authorization: `Bearer ${apiKey}` }, { mid });
    if (!ready.data || ready.data.resultCode !== '0000' || !ready.data.token) {
      const rc = ready.data && ready.data.resultCode;
      console.error('[lucy] ready failed', { http: ready.status, resultCode: rc });
      // 9991: API Key 오류 또는 허용되지 않은 IP
      return json(res, 502, { ok: false, code: rc === '9991' ? 'LUCY_AUTH' : 'LUCY_READY', resultCode: rc || null });
    }

    // 2) 통합결제창 URL 발급
    const checkout = await lucyPost(base, '/api/pay/checkout',
      { Authorization: `Bearer ${apiKey}`, TOKEN: ready.data.token },
      {
        mid,
        orderNo,
        amount: String(order.amount),
        productName: order.productName,
        customerName: name,
        customerPhone: tel,
        type: input.mobile ? 'M' : 'P',
        successUrl: `${origin}/pay-result.html?result=success&orderNo=${orderNo}`,
        failUrl: `${origin}/pay-result.html?result=fail&orderNo=${orderNo}`,
        reservedIndex: order.code, // 결제통보에서 금액 대조에 사용
      });
    if (!checkout.data || checkout.data.resultCode !== '0000' || !checkout.data.paymentUrl) {
      const rc = checkout.data && checkout.data.resultCode;
      console.error('[lucy] checkout failed', { http: checkout.status, resultCode: rc, orderNo });
      return json(res, 502, { ok: false, code: 'LUCY_CHECKOUT', resultCode: rc || null });
    }

    console.log('[lucy] checkout issued', { orderNo, amount: order.amount, code: order.code });
    return json(res, 200, { ok: true, orderNo, amount: order.amount, paymentUrl: checkout.data.paymentUrl });
  } catch (e) {
    console.error('[lucy] request error', e && e.message);
    return json(res, 502, { ok: false, code: 'LUCY_UNREACHABLE' });
  }
};
