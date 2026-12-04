/* 결제사 목록과 노출 방식
 *
 *   PAY_PROVIDER  lucy(기본값) | kovan | both
 *
 * - lucy / kovan : 결제 버튼 1개. 적어 둔 곳이 주 결제사, 나머지는 예비(주 결제사 실패 시 자동 전환).
 * - both         : 결제 버튼을 결제사별로 따로 보여 준다(심사·승인 기간용). 고객이 누른 결제사로만 요청한다.
 *
 * 키가 등록되지 않은 결제사는 어느 방식에서든 빠진다.
 */
const PROVIDERS = { lucy: require('./lucy.js'), kovan: require('./kovan.js') };
const NAMES = Object.keys(PROVIDERS);

const mode = () => {
  const v = (process.env.PAY_PROVIDER || '').trim().toLowerCase();
  return v === 'kovan' || v === 'both' ? v : 'lucy';
};

const isConfigured = (name) => NAMES.includes(name) && PROVIDERS[name].configured();

// 결제 페이지에 따로 보여 줄 버튼. both가 아니면 빈 목록(= 기본 버튼 1개)
const buttons = () => (mode() === 'both' ? NAMES.filter(isConfigured) : []);

// 이번 요청에서 시도할 결제사 순서. requested는 고객이 누른 버튼의 결제사(both일 때만 반영)
const candidates = (requested) => {
  const m = mode();
  if (m === 'both' && NAMES.includes(requested)) return isConfigured(requested) ? [requested] : [];
  const primary = m === 'kovan' ? 'kovan' : 'lucy';
  return [primary, primary === 'lucy' ? 'kovan' : 'lucy'].filter(isConfigured);
};

module.exports = { PROVIDERS, mode, buttons, candidates };
