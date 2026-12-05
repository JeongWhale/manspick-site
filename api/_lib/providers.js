/* 결제사 목록과 노출 방식
 *
 *   PAY_PROVIDER  both(기본값) | lucy | kovan
 *
 * - both         : 결제 버튼을 결제사별로 따로 보여 준다(심사·승인 기간용). 고객이 누른 결제사로만 요청한다.
 *                  키가 아직 없는 결제사의 버튼도 보이며, 누르면 준비 중 안내가 나온다.
 * - lucy / kovan : 결제 버튼 1개. 적어 둔 곳이 주 결제사, 나머지는 예비(주 결제사 실패 시 자동 전환).
 */
const PROVIDERS = { lucy: require('./lucy.js'), kovan: require('./kovan.js') };
const NAMES = Object.keys(PROVIDERS);

const mode = () => {
  const v = (process.env.PAY_PROVIDER || '').trim().toLowerCase();
  return v === 'lucy' || v === 'kovan' ? v : 'both';
};

const isConfigured = (name) => NAMES.includes(name) && PROVIDERS[name].configured();
const anyConfigured = () => NAMES.some(isConfigured);

// 결제 페이지에 따로 보여 줄 버튼. both가 아니면 빈 목록(= 기본 버튼 1개)
const buttons = () => (mode() === 'both' ? NAMES.slice() : []);

// 이번 요청에서 시도할 결제사 순서. requested는 고객이 누른 버튼의 결제사(both일 때만 반영)
const candidates = (requested) => {
  const m = mode();
  if (m === 'both' && NAMES.includes(requested)) return isConfigured(requested) ? [requested] : [];
  const primary = m === 'kovan' ? 'kovan' : 'lucy';
  return [primary, primary === 'lucy' ? 'kovan' : 'lucy'].filter(isConfigured);
};

// 키가 등록되어 실제로 결제창을 열 수 있는 결제사
const ready = () => NAMES.filter(isConfigured);

module.exports = { PROVIDERS, mode, buttons, candidates, anyConfigured, ready };
