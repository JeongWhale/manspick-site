/* 결제창 요청 (Vercel 서버 함수) — POST /api/pay/checkout
 *
 * 화면에서 고른 구성을 받아 금액을 서버에서 다시 계산한 뒤, 결제사에 결제창을 요청한다.
 * 결제사는 두 곳(루시페이먼츠·코반)을 붙일 수 있다. 노출 방식은 api/_lib/providers.js 참고.
 *
 *   PAY_PROVIDER  both(기본값) | lucy | kovan
 *
 * - both: 결제 페이지에 결제사별 버튼이 따로 보이고, 요청의 provider(고객이 누른 버튼)로만 결제창을 연다.
 * - lucy / kovan: 주 결제사 → 예비 결제사 순서로 시도한다(주 결제사 실패 시 자동 전환).
 * - 키가 등록되지 않은 결제사는 쓸 수 없다. 쓸 수 있는 곳이 없으면 NOT_CONFIGURED
 *   (alternative: 다른 결제사는 쓸 수 있는지).
 * - 결제사별 환경변수는 api/_lib/lucy.js, api/_lib/kovan.js 참고. API Key는 브라우저로 내려보내지 않는다.
 *
 * 응답
 *   루시: { ok, provider:'lucy',  orderNo, amount, paymentUrl }  → 결제창 주소로 이동
 *   코반: { ok, provider:'kovan', orderNo, amount, form }        → form.action으로 form.fields를 POST
 */
const { buildOrder } = require('../../pricing.js');
const { json, readBody, originOf } = require('../_lib/common.js');

const { PROVIDERS, candidates: pickCandidates, anyConfigured } = require('../_lib/providers.js');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
  }

  let input;
  try { input = await readBody(req); } catch (e) { return json(res, 400, { ok: false, code: 'BAD_REQUEST' }); }

  const candidates = pickCandidates(input && typeof input.provider === 'string' ? input.provider.trim().toLowerCase() : '');
  if (!candidates.length) return json(res, 503, { ok: false, code: 'NOT_CONFIGURED', alternative: anyConfigured() });

  const order = buildOrder(input || {});
  if (!order) return json(res, 400, { ok: false, code: 'INVALID_ORDER', message: '주문 구성을 확인할 수 없습니다.' });

  const name = String(input.name || '').trim().slice(0, 30);
  const tel = String(input.tel || '').replace(/\D/g, '').slice(0, 11);
  if (!name || tel.length < 10) return json(res, 400, { ok: false, code: 'INVALID_BUYER', message: '이름과 연락처를 확인해 주세요.' });

  const ctx = { order, name, tel, mobile: !!input.mobile, origin: originOf(req) };

  let lastError = null;
  for (const provider of candidates) {
    try {
      const result = await PROVIDERS[provider].createPayment(ctx);
      console.log('[pay] checkout issued', { provider, orderNo: result.orderNo, amount: order.amount, code: order.code, fallback: provider !== candidates[0] });
      return json(res, 200, { ok: true, provider, amount: order.amount, ...result });
    } catch (e) {
      lastError = e;
      console.error('[pay] provider failed', { provider, code: e && e.code, resultCode: e && e.resultCode });
    }
  }
  return json(res, 502, { ok: false, code: (lastError && lastError.code) || 'PAY_FAILED', resultCode: (lastError && lastError.resultCode) || null });
};
