/* 코밴(KOVAN PG, SimplePay) — 브라우저가 결제창 주소로 폼을 전송(POST)하는 방식
 *
 * 서버는 결제창에 보낼 값과 위·변조 방지용 checkHash를 만들어 돌려주고,
 * 결제 페이지가 그 값을 폼으로 결제창에 전송한다. API Key는 서버에서만 쓴다.
 *
 * 환경변수
 *   KOVAN_API_KEY    상점 API Key (32자리)
 *   KOVAN_MID        상점 ID
 *   KOVAN_PAY_URL    결제 서버 주소 (담당자가 따로 전달. 예: https://xxx.kovanpay.com)
 *   KOVAN_PAY_GROUP  (선택) 결제 그룹. 기본값 TOT(통합결제창)
 *   KOVAN_PAY_TYPE   (선택) 결제 수단. 기본값 CC
 */
const crypto = require('crypto');
const { kstStamp, randomId } = require('./common.js');

const config = () => ({
  apiKey: (process.env.KOVAN_API_KEY || '').trim(),
  mid: (process.env.KOVAN_MID || '').trim(),
  base: (process.env.KOVAN_PAY_URL || '').trim().replace(/\/+$/, ''),
  payGroup: (process.env.KOVAN_PAY_GROUP || 'TOT').trim(),
  payType: (process.env.KOVAN_PAY_TYPE || 'CC').trim(),
});

const configured = () => { const c = config(); return !!(c.apiKey && c.mid && /^https:\/\//.test(c.base)); };

// HMAC-SHA256 → Base64 (코밴 공통 규칙)
const hash = (message, apiKey) => crypto.createHmac('sha256', apiKey).update(String(message), 'utf8').digest('base64');

// 응답의 CHECK_HASH 확인: 'valid' | 'invalid' | 'absent'
// 일부 결제수단은 CHECK_HASH가 없거나 문자열 'null'로 온다.
const checkResultHash = (p) => {
  const got = String(p.CHECK_HASH == null ? '' : p.CHECK_HASH).trim();
  if (!got || got === 'null') return 'absent';
  const { apiKey } = config();
  if (!apiKey) return 'invalid';
  const expected = hash(`${p.RESULT_CODE || ''}${p.TID || ''}${p.ORDERNO || ''}`, apiKey);
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? 'valid' : 'invalid';
};

// 예약 필드는 영문·숫자만 안전하게 오가므로 주문 구성 코드를 16진수로 바꿔 싣는다
const encodeCode = (code) => Buffer.from(String(code), 'utf8').toString('hex');
const decodeCode = (hex) => {
  const h = String(hex || '');
  if (!/^([0-9a-f]{2})+$/i.test(h)) return '';
  return Buffer.from(h, 'hex').toString('utf8');
};

// ctx = { order, name, tel, mobile, origin }
const createPayment = async ({ order, name, mobile, origin }) => {
  const c = config();
  const { date, time } = kstStamp();
  const orderNo = `MP${date}${randomId()}`; // 주문번호: 영문·숫자 20자 이내
  const amount = String(order.amount);

  return {
    orderNo,
    form: {
      action: c.base + (mobile ? '/mobilepage/common/mainFrame.pay' : '/paypage/common/mainFrame.pay'),
      method: 'POST',
      fields: {
        mid: c.mid,
        rUrl: `${origin}/api/pay/kovan-return`,
        rMethod: 'POST',
        payGroup: c.payGroup,
        payType: c.payType,
        buyItemnm: order.productName,
        buyReqamt: amount,
        buyItemcd: order.pkg,
        buyerid: orderNo, // 카카오페이 결제 시 필수 항목. 회원 체계가 없어 주문번호를 쓴다
        buyernm: name,
        orderno: orderNo,
        orderdt: date,
        ordertm: time,
        checkHash: hash(orderNo + date + time + amount, c.apiKey),
        reserved01: encodeCode(order.code), // 결과 수신·통보에서 금액 대조에 사용
        notiUseYn: 'Y', // 승인 즉시 통보 + 간편결제·계좌이체 응답에도 CHECK_HASH 포함
      },
    },
  };
};

module.exports = { config, configured, createPayment, hash, checkResultHash, encodeCode, decodeCode };
