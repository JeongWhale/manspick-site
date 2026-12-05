/* 코밴 결제 결과 수신 (Vercel 서버 함수) — POST /api/pay/kovan-return
 *
 * 코밴 결제창은 결제가 끝나면 결과를 이 주소로 폼 전송(POST)한다. (결제 요청의 rUrl)
 * 같은 주소로 두 번 올 수 있다: 승인 직후 코밴 서버가 한 번, 고객 브라우저가 한 번.
 *
 * 하는 일: 위·변조 검증(CHECK_HASH) → 주문 금액 대조 → 서버 로그 기록 → 결제 결과 페이지로 이동.
 * 화면 표시는 안내용이며, 결제 내역은 코밴 관리자 화면과 결제통보(kovan-notify)로 확인한다.
 */
const { parseOrderCode } = require('../../pricing.js');
const { readBody } = require('../_lib/common.js');
const kovan = require('../_lib/kovan.js');

module.exports = async (req, res) => {
  const go = (result, orderNo) => {
    const no = String(orderNo || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
    res.statusCode = 303; // POST로 받은 뒤 결과 페이지를 GET으로 열게 한다
    res.setHeader('Location', `/pay-result.html?result=${result}${no ? `&orderNo=${no}` : ''}`);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  };
  if (req.method !== 'POST') return go('fail');

  let p;
  try { p = await readBody(req); } catch (e) { return go('fail'); }
  if (!p || typeof p !== 'object') return go('fail');

  const hashState = kovan.checkResultHash(p); // valid | invalid | absent
  const order = parseOrderCode(kovan.decodeCode(p.RESERVED01));
  const approved = String(p.APPROAMT || p.APPROVAMT || '').replace(/\D/g, '');
  const amountOk = order && approved ? Number(approved) === order.amount : null;
  const success = p.RESULT_CODE === 'EC0000' && hashState !== 'invalid' && amountOk !== false;

  // 개인정보(이름·카드번호)는 로그에 남기지 않는다
  console.log('[kovan-return]', {
    success, hash: hashState, result_code: p.RESULT_CODE, order_no: p.ORDERNO, tid: p.TID,
    pay_method: p.PAY_METHOD, approve_amount: approved || null, amount_matches_order: amountOk,
  });
  if (hashState === 'invalid') console.error('[kovan-return] CHECK_HASH 불일치 — 위·변조 의심', { order_no: p.ORDERNO, tid: p.TID });
  if (amountOk === false) console.error('[kovan-return] AMOUNT MISMATCH — 수동 확인 필요', { order_no: p.ORDERNO, expected: order.amount, got: approved });

  return go(success ? 'success' : 'fail', p.ORDERNO);
};
