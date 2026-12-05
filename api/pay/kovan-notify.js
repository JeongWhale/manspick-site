/* 코밴 결제통보 수신 (Vercel 서버 함수) — POST /api/pay/kovan-notify
 *
 * 코밴이 결제·취소 결과를 이 주소로 보낸다. (코밴 담당자에게 Notify URL로 등록)
 *   https://www.manspick.co.kr/api/pay/kovan-notify
 *
 * 하는 일: 위·변조 검증(CHECK_HASH) → 주문 금액 대조 → 서버 로그에 기록 → 200 응답.
 * 주문 저장소(DB)는 아직 없으므로, 결제 내역은 Vercel 로그와 코밴 관리자 화면에서 확인한다.
 * 받지 못하면 코밴이 최대 5회 다시 보낸다.
 */
const { parseOrderCode } = require('../../pricing.js');
const { json, readBody } = require('../_lib/common.js');
const kovan = require('../_lib/kovan.js');

// 통보는 결제수단에 따라 필드 이름의 대소문자가 섞여 온다 → 대문자로 통일
const upperKeys = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [String(k).toUpperCase(), v]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { ok: false }); }

  let n;
  try { n = await readBody(req); } catch (e) { return json(res, 400, { ok: false }); }
  if (!n || typeof n !== 'object' || Array.isArray(n)) return json(res, 400, { ok: false });
  n = upperKeys(n);

  const { mid } = kovan.config();
  if (mid && n.MID && String(n.MID).trim() !== mid) {
    console.error('[kovan-noti] mid mismatch', { order_no: n.ORDERNO || n.ORDER_NO });
    return json(res, 403, { ok: false });
  }

  const hashState = kovan.checkResultHash(n); // valid | invalid | absent
  if (hashState === 'invalid') {
    console.error('[kovan-noti] CHECK_HASH rejected', { order_no: n.ORDERNO, tid: n.TID });
    return json(res, 401, { ok: false });
  }

  const order = parseOrderCode(kovan.decodeCode(n.RESERVED01));
  const approved = String(n.APPROAMT || n.APPROVAMT || '').replace(/\D/g, '');
  const amountOk = order && approved ? Number(approved) === order.amount : null;

  // 개인정보(이름·연락처·카드번호)는 로그에 남기지 않는다
  console.log('[kovan-noti]', {
    hash: hashState, result_code: n.RESULT_CODE, order_no: n.ORDERNO || n.ORDER_NO || null, tid: n.TID,
    org_tid: n.ORG_TID || null, pay_group: n.PAY_GROUP || n.PAYGROUP || null, pay_method: n.PAY_METHOD || n.PAYMETHOD || null,
    approve_amount: approved || null, cancel_amount: n.CANCEL_AMT || null, amount_matches_order: amountOk,
  });
  if (amountOk === false) console.error('[kovan-noti] AMOUNT MISMATCH — 수동 확인 필요', { order_no: n.ORDERNO, expected: order.amount, got: approved });

  return json(res, 200, { ok: true });
};
