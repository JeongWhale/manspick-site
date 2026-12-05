/* MANSPICK — 결제 페이지 */
(() => {
  const { packages, packageIncludes, buildOrder } = window.MP_PRICING;
  const $ = (id) => document.getElementById(id);
  const won = (n) => n.toLocaleString('ko-KR');

  // ── 주문 구성: 주소의 패키지·옵션 값만 읽고, 금액은 항상 가격표로 다시 계산 ──
  const params = new URLSearchParams(window.location.search);
  const selection = {
    pkg: params.get('pkg'),
    'clothes-rental': params.get('clothes-rental'),
    'clothes-brand': params.get('clothes-brand'),
    addons: (params.get('addons') || '').split(',').filter(Boolean),
  };
  const built = buildOrder(selection);
  if (!built) {
    $('empty-state').classList.remove('hidden');
    return;
  }
  const { pkg, lines, amount: total } = built;

  // ── 주문 내용 표시 ──
  $('pkg-name').textContent = packages[pkg].name;
  $('pkg-price').textContent = won(packages[pkg].price);
  packageIncludes[pkg].forEach((t) => {
    const li = document.createElement('li');
    li.className = 'text-xs text-zinc-400 bg-white/5 rounded-full px-2 py-0.5';
    li.textContent = t;
    $('pkg-includes').appendChild(li);
  });
  if (lines.length) {
    $('addon-block').classList.remove('hidden');
    lines.forEach((l) => {
      const li = document.createElement('li');
      li.className = 'flex justify-between gap-3';
      const name = document.createElement('span');
      name.className = 'text-zinc-300';
      name.textContent = l.label;
      const price = document.createElement('span');
      price.className = 'text-zinc-200 tabular-nums shrink-0';
      price.textContent = `+${won(l.price)}원`;
      li.append(name, price);
      $('addon-lines').appendChild(li);
    });
  }
  $('total').textContent = won(total);
  $('pay-amount').textContent = won(total);
  $('pay-amount-kovan').textContent = won(total);
  $('back-link').href = `recommend.html?pkg=${pkg}`;
  $('checkout').classList.remove('hidden');

  // ── 연락처 자동 하이픈 ──
  const phone = $('buyer-phone');
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '').slice(0, 11);
    phone.value = d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  });

  // ── 결제 버튼: 결제사별 버튼을 따로 보여 줄지 서버에 묻는다 (실패하면 기본 버튼 1개 그대로) ──
  let readyProviders = null; // 실제로 결제창을 열 수 있는 결제사. 서버 응답을 받기 전에는 알 수 없음(null)
  fetch('/api/pay/providers').then((r) => (r.ok ? r.json() : null)).then((d) => {
    const list = d && d.ok && Array.isArray(d.buttons) ? d.buttons : [];
    if (d && d.ok && Array.isArray(d.ready)) readyProviders = d.ready;
    if (list.includes('lucy') && list.includes('kovan')) {
      $('pay-submit').dataset.provider = 'lucy';
      $('pay-label-lucy').classList.remove('hidden');
      $('pay-submit-kovan').classList.replace('hidden', 'inline-flex');
    }
  }).catch(() => { /* 기본 버튼 1개로 진행 */ });

  // ── 결제 ──
  const error = $('form-error');
  const fail = (msg, el) => {
    error.textContent = msg;
    error.classList.remove('hidden');
    el?.focus();
  };
  $('pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    error.classList.add('hidden');
    const name = $('buyer-name').value.trim();
    const tel = phone.value.replace(/\D/g, '');
    if (!name) return fail('이름을 입력해 주세요.', $('buyer-name'));
    if (tel.length < 10) return fail('연락처를 정확히 입력해 주세요.', phone);
    if (!$('agree-terms').checked) return fail('이용약관 및 취소·환불 규정에 동의해 주세요.', $('agree-terms'));
    if (!$('agree-privacy').checked) return fail('개인정보 수집·이용에 동의해 주세요.', $('agree-privacy'));

    const provider = (e.submitter && e.submitter.dataset.provider) || undefined; // 누른 버튼의 결제사 (기본 버튼이면 서버가 정함)
    const buttons = [$('pay-submit'), $('pay-submit-kovan')];
    const providerNames = { lucy: '루시페이먼츠', kovan: '코밴(KOVAN)' };
    const preparingNote = (p) => `${providerNames[p]} 결제는 준비 중입니다. ${providerNames[p === 'kovan' ? 'lucy' : 'kovan']} 결제 버튼을 이용해 주세요.`;
    // 누른 결제사가 아직 연결 전이면: 결제 요청 없이 준비 중 안내 창을 연다 (다른 결제사는 열려 있는 경우)
    if (provider && readyProviders && readyProviders.length && !readyProviders.includes(provider)) {
      window.open(`pay-preparing.html?provider=${provider}`, 'mp-pay', 'width=520,height=760');
      return fail(preparingNote(provider));
    }
    const mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    // PC는 결제창을 팝업으로 연다. 팝업 차단을 피하려면 클릭 직후에 먼저 열어 두어야 한다.
    const popup = mobile ? null : window.open('', 'mp-pay', 'width=520,height=760');
    buttons.forEach((b) => { b.disabled = true; b.classList.add('opacity-60'); });

    let result = null;
    try {
      const r = await fetch('/api/pay/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selection, name, tel, mobile, provider }),
      });
      result = await r.json().catch(() => null);
      const usePopup = popup && !popup.closed;
      const showWaiting = () => {
        $('pay-waiting').classList.remove('hidden');
        $('pay-waiting').scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      // 방식 1) 결제창 주소를 받은 경우(루시): 그 주소로 이동
      if (r.ok && result && result.ok && result.paymentUrl) {
        if (usePopup) { popup.location.href = result.paymentUrl; showWaiting(); }
        else window.location.href = result.paymentUrl; // 모바일이거나 팝업이 차단된 경우 현재 창에서 이동
        return;
      }
      // 방식 2) 결제창에 보낼 값을 받은 경우(코밴): 폼으로 결제창에 전송
      if (r.ok && result && result.ok && result.form && /^https:\/\//.test(result.form.action)) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = result.form.action;
        form.acceptCharset = 'UTF-8';
        form.className = 'hidden';
        for (const [key, value] of Object.entries(result.form.fields || {})) {
          const input = document.createElement('input');
          input.type = 'hidden'; input.name = key; input.value = value;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        if (usePopup) {
          window.name = 'mp-checkout'; // 결제창이 원래 창을 찾을 수 있도록 이름을 지정
          try { popup.resizeTo(830, 700); } catch (err) { /* 크기 조절이 막혀도 결제는 진행 */ }
          form.target = 'mp-pay';
          showWaiting();
        }
        form.submit();
        if (usePopup) form.remove();
        return;
      }
    } catch (err) { /* 네트워크 오류 → 아래에서 안내 */ }
    finally {
      buttons.forEach((b) => { b.disabled = false; b.classList.remove('opacity-60'); });
    }
    if (popup && !popup.closed) popup.close();

    // 결제 키가 아직 연결되지 않은 경우(또는 결제 서버가 없는 로컬 미리보기): 결제 없이 카카오톡 예약으로 안내
    const notConfigured = !result || result.code === 'NOT_CONFIGURED';
    // 누른 결제사만 아직 준비 전이고 다른 결제사는 열려 있는 경우: 다른 버튼으로 안내
    if (result && result.code === 'NOT_CONFIGURED' && provider && result.alternative) return fail(preparingNote(provider));
    const summary = [`[맨즈픽 예약 문의]`, `${packages[pkg].name} 패키지 ${won(packages[pkg].price)}원`,
      ...lines.map((l) => `+ ${l.label} ${won(l.price)}원`), `합계 ${won(total)}원`].join('\n');
    let copied = false;
    try { await navigator.clipboard.writeText(summary); copied = true; } catch (err) { /* 복사 실패해도 안내는 표시 */ }
    $('copy-note').textContent = copied
      ? '구성 내용을 복사해 두었으니 채팅창에 붙여넣기만 하세요.'
      : '채팅창에 선택하신 패키지와 옵션을 알려 주세요.';
    $('pay-pending').classList.remove('hidden');
    $('pay-pending').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // 결제창(팝업)의 결과 페이지가 보내는 알림을 받아 화면에 반영
  window.addEventListener('message', (e) => {
    if (e.origin !== window.location.origin || !e.data || e.data.type !== 'mp-pay-result') return;
    $('pay-waiting').classList.add('hidden');
    const box = $(e.data.result === 'success' ? 'pay-done' : 'pay-failed');
    if (e.data.result === 'success') { $('pay-form').querySelectorAll('section, #pay-buttons').forEach((el) => el.classList.add('hidden')); }
    box.classList.remove('hidden');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
