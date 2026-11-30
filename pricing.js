/* MANSPICK — 패키지·추가옵션 가격표 (맞춤 설계 퀴즈와 결제 페이지가 함께 사용) */
(() => {
  const packages = {
    one:    { name: 'ONE',     price: 85000,  original: 120000 },
    hybrid: { name: 'HYBRID',  price: 160000, original: 210000 },
    allday: { name: 'ALL DAY', price: 500000, original: 890000 },
  };

  const addonPrices = {
    'hair':           70000,
    'clothes-rental': 25000,
    'clothes-brand':  50000,
    'dslr':           120000,
    'ai':             70000,
    'shopping':       100000,
    'lecture':        50000,
  };

  // Outfits per package (limits qty-based addons)
  const packageOutfits = { one: 1, hybrid: 2, allday: 4 };

  const packageIncludes = {
    one: [
      '1:1 사전 컨설팅', '의상 가이드 + 코디북', '1시간30분 촬영 · 1벌 · 스팟7',
      '포즈·표정 디렉팅', '원본 300장+', '프리미엄 보정 5장', '무제한 수정', '무료 재촬영'
    ],
    hybrid: [
      '1:1 사전 컨설팅', '의상 가이드 + 코디북', '그루밍 노션',
      '2시간 촬영 · 2벌 · 스팟14', '포즈·표정 디렉팅', '원본 500장+',
      '프리미엄 보정 7장', '무제한 수정', '무료 재촬영'
    ],
    allday: [
      '1:1 사전 컨설팅', '외모 피드백 + 코디북', '그루밍 노션',
      '헤어 스타일링 + 메이크업', '5시간+ 촬영 · 4벌 · N장소', '차량 이동',
      '포즈·표정 디렉팅', '원본 700장+', '프리미엄 보정 12장', '무제한 수정', '무료 재촬영'
    ],
  };

  const addonLabels = {
    'hair': '헤어 & 메이크업',
    'clothes-rental': '인플루언서 의류 대여',
    'clothes-brand': '브랜드 1코디 제작',
    'dslr': 'DSLR 스냅 촬영',
    'ai': 'AI 프로필 2장',
    'shopping': '오프라인 동행쇼핑',
    'lecture': '스마트폰 사진 강의',
  };

  // 주문 계산: 화면(결제 페이지)과 서버(결제 요청)가 같은 함수로 금액을 계산한다.
  // input = { pkg, 'clothes-rental': 수량, 'clothes-brand': 수량, addons: ['hair', ...] }
  const QTY_ADDONS = ['clothes-rental', 'clothes-brand'];
  function buildOrder(input) {
    const pkg = input && input.pkg;
    if (!Object.prototype.hasOwnProperty.call(packages, pkg)) return null;
    const maxOutfits = packageOutfits[pkg] || 1;
    const lines = [];
    const qty = {};
    QTY_ADDONS.forEach((id) => {
      const n = Math.min(maxOutfits, Math.max(0, parseInt(input[id], 10) || 0));
      qty[id] = n;
      if (n > 0) lines.push({ id, label: `${addonLabels[id]} ×${n}`, price: addonPrices[id] * n });
    });
    const addons = [...new Set(Array.isArray(input.addons) ? input.addons : [])]
      .filter((id) => Object.prototype.hasOwnProperty.call(addonPrices, id) && !QTY_ADDONS.includes(id));
    addons.forEach((id) => lines.push({ id, label: addonLabels[id], price: addonPrices[id] }));
    const amount = packages[pkg].price + lines.reduce((sum, l) => sum + l.price, 0);
    const productName = `맨즈픽 ${packages[pkg].name} 패키지` + (lines.length ? ` 외 ${lines.length}건` : '');
    // code: 주문 구성을 짧게 적은 값 (결제통보에서 금액 대조용). 예: hybrid|2|0|hair,ai
    const code = [pkg, qty['clothes-rental'], qty['clothes-brand'], addons.join(',')].join('|');
    return { pkg, lines, amount, productName, code };
  }
  function parseOrderCode(code) {
    const [pkg, rental, brand, addons] = String(code || '').split('|');
    return buildOrder({ pkg, 'clothes-rental': rental, 'clothes-brand': brand, addons: addons ? addons.split(',') : [] });
  }

  const api = { packages, addonPrices, packageOutfits, packageIncludes, addonLabels, buildOrder, parseOrderCode };
  if (typeof window !== 'undefined') window.MP_PRICING = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
