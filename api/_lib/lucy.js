/* 루시페이먼츠 — 서버가 결제창 주소(paymentUrl)를 발급받아 돌려주는 방식
 *
 * 환경변수
 *   LUCY_API_KEY   연동 API Key
 *   LUCY_MID       가맹점 MID
 *   LUCY_API_BASE  (선택) 기본값은 샌드박스 https://dev.lucypayments.com
 *                  운영은 https://pay.lucypayments.com
 */
const { kstStamp, randomId, payError } = require('./common.js');

const SANDBOX_BASE = 'https://dev.lucypayments.com';

const config = () => ({
  apiKey: (process.env.LUCY_API_KEY || '').trim(),
  mid: (process.env.LUCY_MID || '').trim(),
  base: (process.env.LUCY_API_BASE || SANDBOX_BASE).trim().replace(/\/+$/, ''),
});

const configured = () => { const c = config(); return !!(c.apiKey && c.mid); };

const post = async (base, path, headers, body) => {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  let data = null;
  try { data = await r.json(); } catch (e) { /* JSON이 아닌 응답 */ }
  return { status: r.status, data };
};

// ctx = { order, name, tel, mobile, origin }
const createPayment = async ({ order, name, tel, mobile, origin }) => {
  const { apiKey, mid, base } = config();
  const orderNo = `MP${kstStamp().date}-${randomId()}`;

  let ready;
  let checkout;
  try {
    // 1) TOKEN 발급
    ready = await post(base, '/api/pay/ready', { Authorization: `Bearer ${apiKey}` }, { mid });
    if (!ready.data || ready.data.resultCode !== '0000' || !ready.data.token) {
      const rc = ready.data && ready.data.resultCode;
      console.error('[lucy] ready failed', { http: ready.status, resultCode: rc });
      // 9991: API Key 오류 또는 허용되지 않은 IP
      throw payError(rc === '9991' ? 'LUCY_AUTH' : 'LUCY_READY', rc);
    }

    // 2) 통합결제창 URL 발급
    checkout = await post(base, '/api/pay/checkout',
      { Authorization: `Bearer ${apiKey}`, TOKEN: ready.data.token },
      {
        mid,
        orderNo,
        amount: String(order.amount),
        productName: order.productName,
        customerName: name,
        customerPhone: tel,
        type: mobile ? 'M' : 'P',
        successUrl: `${origin}/pay-result.html?result=success&orderNo=${orderNo}`,
        failUrl: `${origin}/pay-result.html?result=fail&orderNo=${orderNo}`,
        reservedIndex: order.code, // 결제통보에서 금액 대조에 사용
      });
  } catch (e) {
    if (e && e.code) throw e;
    console.error('[lucy] request error', e && e.message);
    throw payError('LUCY_UNREACHABLE');
  }

  if (!checkout.data || checkout.data.resultCode !== '0000' || !checkout.data.paymentUrl) {
    const rc = checkout.data && checkout.data.resultCode;
    console.error('[lucy] checkout failed', { http: checkout.status, resultCode: rc, orderNo });
    throw payError('LUCY_CHECKOUT', rc);
  }
  return { orderNo, paymentUrl: checkout.data.paymentUrl };
};

module.exports = { configured, createPayment };
