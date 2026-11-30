/* 결제통보 수신 (Vercel 서버 함수) — POST /api/pay/notify
 *
 * 루시페이먼츠가 결제·취소 결과를 이 주소로 보낸다. (루시 담당자에게 통보 URL로 등록)
 *   https://www.manspick.co.kr/api/pay/notify
 *
 * 하는 일: 서명 검증 → 주문 금액 대조 → 서버 로그에 기록 → 200 응답.
 * 주문 저장소(DB)는 아직 없으므로, 결제 내역은 Vercel 로그와 루시 관리자 화면에서 확인한다.
 *
 * 환경변수
 *   LUCY_NOTI_SECRET  MID별 통보 비밀키(secret). 설정하면 서명이 없거나 틀린 통보는 거부한다.
 *   LUCY_MID          가맹점 MID (다른 MID의 통보는 거부)
 */
const crypto = require('crypto');
const { parseOrderCode } = require('../../pricing.js');

const readBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
};

// 금액: 쉼표와 불필요한 소수점 이하 0 제거 / 날짜: 숫자 8자리
const amountStr = (v) => String(v == null ? '' : v).trim().replace(/,/g, '').replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
const dateStr = (v) => String(v == null ? '' : v).replace(/\D/g, '').slice(0, 8);

const signTarget = (n) => {
  const t = (v) => String(v == null ? '' : v).trim();
  const canceled = Number(amountStr(n.cancel_amount) || 0) > 0 && /CANCEL|PARTIAL/i.test(t(n.status));
  return canceled
    ? [t(n.mid), t(n.tid), t(n.auth_no), amountStr(n.cancel_amount), dateStr(n.cancel_date) || dateStr(n.approve_date)].join('|')
    : [t(n.mid), t(n.tid), t(n.auth_no), amountStr(n.approve_amount), dateStr(n.approve_date)].join('|');
};

const verify = (n, secret) => {
  const expected = crypto.createHmac('sha256', secret.trim()).update(signTarget(n), 'utf8').digest('hex');
  const got = String(n.signature || '').trim().toLowerCase();
  if (got.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
};

module.exports = async (req, res) => {
  const end = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return end(405, { ok: false }); }

  let n;
  try { n = await readBody(req); } catch (e) { return end(400, { ok: false }); }
  if (!n || typeof n !== 'object') return end(400, { ok: false });

  const mid = (process.env.LUCY_MID || '').trim();
  if (mid && String(n.mid || '').trim() !== mid) {
    console.error('[lucy-noti] mid mismatch', { order_no: n.order_no });
    return end(403, { ok: false });
  }

  const secret = process.env.LUCY_NOTI_SECRET || '';
  let verified = false;
  if (secret) {
    if (!n.signature || !verify(n, secret)) {
      console.error('[lucy-noti] signature rejected', { order_no: n.order_no, tid: n.tid, hasSignature: !!n.signature });
      return end(401, { ok: false });
    }
    verified = true;
  }

  // 주문 구성(reserved_index_1)으로 금액을 다시 계산해 승인 금액과 대조
  const order = parseOrderCode(n.reserved_index_1);
  const amountOk = order ? Number(amountStr(n.approve_amount)) === order.amount : null;

  // 개인정보(이름·연락처·카드번호)는 로그에 남기지 않는다
  console.log('[lucy-noti]', {
    verified, order_no: n.order_no, status: n.status, pay_method: n.pay_method, tid: n.tid,
    approve_amount: n.approve_amount, cancel_amount: n.cancel_amount, product: n.product_name,
    order_code: n.reserved_index_1, amount_matches_order: amountOk,
  });
  if (amountOk === false) console.error('[lucy-noti] AMOUNT MISMATCH — 수동 확인 필요', { order_no: n.order_no, expected: order.amount, got: n.approve_amount });

  return end(200, { ok: true });
};
