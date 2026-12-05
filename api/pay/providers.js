/* 결제 버튼 목록 (Vercel 서버 함수) — GET /api/pay/providers
 *
 * 결제 페이지가 버튼을 몇 개 보여 줄지 묻는다.
 *   { ok, buttons: ['lucy', 'kovan'] } → 결제사별 버튼 (PAY_PROVIDER=both, 기본값)
 *   { ok, buttons: [] }                → 기본 결제 버튼 1개 (PAY_PROVIDER=lucy 또는 kovan)
 *   ready: 키가 등록되어 실제로 결제창을 열 수 있는 결제사. 여기에 없는 결제사의 버튼은 준비 중 안내 창을 연다.
 * 키 값은 내려보내지 않는다.
 */
const { json } = require('../_lib/common.js');
const { buttons, ready } = require('../_lib/providers.js');

module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return json(res, 405, { ok: false }); }
  res.setHeader('Cache-Control', 'no-store');
  return json(res, 200, { ok: true, buttons: buttons(), ready: ready() });
};
