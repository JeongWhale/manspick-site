/* @license MANSPICK 804-18-02180 */
void function(_mp){if(typeof document==='undefined')return;var _s=document.createElement('meta');_s.name='generator';_s.content=_mp;document.head.appendChild(_s)}('mp-2k26-jhu-8041802180');

// Cursor glow follow (desktop only)
(() => {
  const glow = document.getElementById('cursor-glow');
  if (!glow || window.matchMedia('(pointer: coarse)').matches) return;
  let raf;
  document.addEventListener('mousemove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      glow.style.setProperty('--gx', e.clientX + 'px');
      glow.style.setProperty('--gy', e.clientY + 'px');
      glow.style.opacity = '1';
      raf = null;
    });
  });
  document.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
})();

// Confetti burst on consultation CTA hover & click
(() => {
  const colors = ['#2D76F6', '#57C3FA', '#fff', '#93C5FD', '#60A5FA', '#FBBF24', '#F472B6', '#A78BFA'];
  const burst = (x, y, big) => {
    const count = big ? 50 : 35;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      const size = Math.random() * (big ? 8 : 6) + 3;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.8;
      const velocity = Math.random() * (big ? 180 : 130) + 70;
      const dx = Math.cos(angle) * velocity;
      const dy = Math.sin(angle) * velocity - 50;
      const shapes = ['50%', '2px', '0'];
      p.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:${shapes[i%3]};background:${colors[i%colors.length]};pointer-events:none;z-index:9999;opacity:1;`;
      document.body.appendChild(p);
      const spin = Math.random() * 720 - 360;
      p.animate([
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px,${dy + 100}px) scale(0) rotate(${spin}deg)`, opacity: 0 }
      ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' })
        .onfinish = () => p.remove();
    }
  };
  let hoverCooldown = false;
  document.addEventListener('mouseover', (e) => {
    const link = e.target.closest('a[href*="pf.kakao.com"]');
    if (!link || hoverCooldown) return;
    hoverCooldown = true;
    const rect = link.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, false);
    setTimeout(() => { hoverCooldown = false; }, 1500);
  });
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="pf.kakao.com"]');
    if (!link) return;
    const rect = link.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
  });
})();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// Notification stagger animation
(() => {
  const screen = document.getElementById('notif-screen');
  if (!screen) return;
  const cards = screen.querySelectorAll('.notif-card');
  let triggered = false;
  const notifObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !triggered) {
        triggered = true;
        cards.forEach((card, i) => {
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, i * 180);
        });
        notifObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });
  notifObserver.observe(screen);
})();

// Team influencer image slideshow
(() => {
  const img = document.getElementById('team-influencer-img');
  if (!img) return;
  const srcs = [
    'images/team-influencer-3.jpg',
    'images/team-influencer-5.jpg',
    'images/location-3.jpg',
  ];
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % srcs.length;
    img.style.opacity = '0';
    setTimeout(() => {
      img.src = srcs[idx];
      img.style.opacity = '1';
    }, 500);
  }, 4000);
})();

// Lead magnet modal
(() => {
  const modal = document.getElementById('lead-modal');
  if (!modal) return;
  const backdrop = modal.querySelector('.lead-modal-backdrop');
  const closeBtn = document.getElementById('lead-modal-close');
  const openBtn = document.getElementById('open-leadmodal-cta');

  const open = () => {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const close = () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  // Open triggers: dedicated button + all [data-open-lead-modal] links
  if (openBtn) openBtn.addEventListener('click', open);
  document.querySelectorAll('[data-open-lead-modal]').forEach(el => {
    el.addEventListener('click', (e) => { e.preventDefault(); open(); });
  });

  // Close triggers
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (backdrop) backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });
})();

// Footer business info modal
(() => {
  const modal = document.getElementById('biz-modal');
  const openBtn = document.getElementById('biz-info-open');
  if (!modal || !openBtn) return;
  const closeBtn = document.getElementById('biz-modal-close');
  const backdrop = modal.querySelector('.biz-modal-backdrop');
  const open = () => {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  };
  const close = () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    openBtn.focus();
  };
  openBtn.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });
})();

// Mobile nav toggle
(() => {
  const btn = document.getElementById('mobile-menu-toggle');
  const menu = document.getElementById('mobile-menu');
  const icon = document.getElementById('mobile-menu-icon');
  if (!btn || !menu) return;
  const close = () => {
    menu.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', '메뉴 열기');
    if (icon) icon.setAttribute('icon', 'solar:hamburger-menu-linear');
  };
  const open = () => {
    menu.classList.remove('hidden');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', '메뉴 닫기');
    if (icon) icon.setAttribute('icon', 'solar:close-circle-linear');
  };
  btn.addEventListener('click', () => {
    if (menu.classList.contains('hidden')) open();
    else close();
  });
  menu.querySelectorAll('.mobile-nav-link').forEach((a) => {
    a.addEventListener('click', close);
  });
  // Close if resized above lg
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 1024) close();
  });
})();

// WHY self-check chips → scroll to lead-magnet, persist concern
(() => {
  const chips = document.querySelectorAll('.selfcheck-chip');
  const result = document.getElementById('selfcheck-result');
  if (!chips.length) return;
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const concern = chip.dataset.selfcheck || '';
      chips.forEach((c) => c.classList.remove('bg-accent-500/20', 'border-accent-400', 'text-white'));
      chip.classList.add('bg-accent-500/20', 'border-accent-400', 'text-white');
      try { sessionStorage.setItem('manspick-concern', concern); } catch (e) {}
    });
  });
})();

// WHY section — radar chart (expert analysis) with dynamic concern data
(() => {
  const canvas = document.getElementById('analysisChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const ctx = canvas.getContext('2d');

  // 고민별 "현재 상태" 데이터 — 각 고민에 따라 취약 영역이 다르게 표현됨
  //                        [앵글·구도, 포즈·자세, 표정·시선, 의상·스타일링, 조명·색감, 보정 완성도]
  const concernData = {
    default:                [62, 58, 68, 60, 52, 48],
    '프로필 사진이 어색해요': [55, 35, 30, 58, 50, 45],  // 포즈·표정이 특히 낮음
    '소개팅 앞두고 급해요':   [60, 55, 62, 32, 48, 28],  // 의상·보정 준비 부족
    '거울과 사진이 달라요':   [28, 52, 60, 55, 30, 42],  // 앵글·조명이 특히 낮음
  };

  const afterData = [94, 90, 95, 92, 97, 90]; // 맨즈픽 디렉팅 후 (항상 고정)

  const chart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['앵글·구도', '포즈·자세', '표정·시선', '의상·스타일링', '조명·색감', '보정 완성도'],
      datasets: [
        {
          label: '현재 상태',
          data: [...concernData.default],
          backgroundColor: 'rgba(255,255,255,0.06)',
          borderColor: 'rgba(180,180,180,0.6)',
          borderWidth: 2,
          pointBackgroundColor: 'rgba(180,180,180,0.9)',
          pointBorderColor: '#0a0a0a',
          pointRadius: 3,
        },
        {
          label: '맨즈픽 디렉팅 후',
          data: afterData,
          backgroundColor: 'rgba(45,118,246,0.22)',
          borderColor: '#2d76f6',
          borderWidth: 3,
          pointBackgroundColor: '#2d76f6',
          pointBorderColor: '#ffffff',
          pointRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      elements: { line: { tension: 0.3 } },
      animation: { duration: 600, easing: 'easeOutQuart' },
      scales: {
        r: {
          suggestedMin: 0,
          suggestedMax: 100,
          angleLines: { color: 'rgba(255,255,255,0.08)' },
          grid: { color: 'rgba(255,255,255,0.08)' },
          pointLabels: {
            color: '#e5e5e5',
            font: { family: "'Pretendard', sans-serif", size: 12, weight: '500' },
          },
          ticks: { display: false, backdropColor: 'transparent' },
        },
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#ffffff',
            font: { family: "'Pretendard', sans-serif", size: 13 },
            padding: 18,
            boxWidth: 14,
            boxHeight: 14,
          },
        },
        tooltip: {
          backgroundColor: 'rgba(10,10,10,0.9)',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          titleColor: '#fff',
          bodyColor: '#e5e5e5',
          padding: 12,
        },
      },
    },
  });

  // 고민별 해결 카피
  const solutionCopy = {
    default: `"6년간 <span class="text-accent-400 font-bold">1,127명</span>을 촬영한 전문가가<br>당신의 <span class="text-accent-400 font-bold">앵글·톤·스타일</span>을 직접 설계합니다."`,
    '프로필 사진이 어색해요': `"수백 명의 어색한 남성을 코칭한 경험으로<br><span class="text-accent-400 font-bold">표정·포즈·시선</span>을 현장에서 직접 디렉팅합니다."`,
    '소개팅 앞두고 급해요': `"촬영 전 <span class="text-accent-400 font-bold">의상 피드백부터 코디 제안</span>까지,<br>급해도 괜찮습니다. 최적의 준비를 도와드립니다."`,
    '거울과 사진이 달라요': `"실물보다 사진이 안 나오는 건 <span class="text-accent-400 font-bold">앵글과 조명</span> 문제입니다.<br>얼굴형·체형에 맞는 최적의 각도를 찾아드립니다."`,
  };

  const solutionEl = document.getElementById('selfcheck-solution');

  // Self-check 칩 클릭 시 차트 + 솔루션 텍스트 동시 업데이트
  document.querySelectorAll('.selfcheck-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.selfcheck || 'default';
      const newData = concernData[key] || concernData.default;
      chart.data.datasets[0].data = [...newData];
      chart.update();

      // 솔루션 텍스트 즉시 교체 + fade-in
      if (solutionEl) {
        solutionEl.style.transition = 'none';
        solutionEl.style.opacity = '0';
        solutionEl.innerHTML = solutionCopy[key] || solutionCopy.default;
        // force reflow then fade in
        void solutionEl.offsetHeight;
        solutionEl.style.transition = 'opacity 0.25s ease';
        solutionEl.style.opacity = '1';
      }
    });
  });
})();

// Promo bar: show after hero, countdown + seat sync
(() => {
  const bar = document.getElementById('promo-bar');
  const nav = document.getElementById('main-nav');
  const hero = document.getElementById('hero');
  const promoMonthLabel = document.getElementById('promo-month-label');
  const ctaMonthLabel = document.getElementById('cta-month-label');
  const getKstDateParts = () => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(new Date());
    return {
      year: Number(parts.find((part) => part.type === 'year').value),
      month: Number(parts.find((part) => part.type === 'month').value),
    };
  };
  const updateMonthLabels = () => {
    const { year, month } = getKstDateParts();
    const nextMonth = month === 12 ? 1 : month + 1;
    if (promoMonthLabel) promoMonthLabel.textContent = month + '월 한정 최대 44% 할인';
    if (ctaMonthLabel) ctaMonthLabel.textContent = year + '년 ' + month + '월 잔여 7석 · ' + nextMonth + '월 예약 오픈';
  };
  updateMonthLabels();
  if (bar && hero) {
    const onScroll = () => {
      const heroBottom = hero.getBoundingClientRect().bottom;
      const show = heroBottom < 0;
      bar.classList.toggle('-translate-y-full', !show);
      bar.classList.toggle('translate-y-0', show);
      if (nav) {
        nav.style.top = show ? '34px' : '';
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  const timer = document.getElementById('promo-timer');
  const seats = document.getElementById('promo-seats');
  if (!timer) return;
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
    let diff = Math.max(0, end - now);
    const days = Math.floor(diff / 86400000); diff -= days * 86400000;
    const hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
    const mins = Math.floor(diff / 60000); diff -= mins * 60000;
    const secs = Math.floor(diff / 1000);
    timer.textContent = days + '일 ' + pad(hours) + ':' + pad(mins) + ':' + pad(secs);
  };
  const syncSeats = () => {
    if (!seats) return;
    const els = document.querySelectorAll('.slot-remaining');
    let total = 0;
    els.forEach((el) => { total += parseInt(el.textContent, 10) || 0; });
    seats.textContent = total;
  };
  tick();
  syncSeats();
  setInterval(tick, 1000);
  setInterval(syncSeats, 3000);
})();

// Live slot counter — urgency scarcity feature
(() => {
  const packages = {
    one: { total: 14, remaining: 6, label: 'ONE' },
    hybrid: { total: 10, remaining: 3, label: 'HYBRID' },
    allday: { total: 6, remaining: 2, label: 'ALL DAY' },
  };
  const toast = document.getElementById('slot-toast');
  const toastText = document.getElementById('slot-toast-text');
  const render = (animate = false) => {
    document.querySelectorAll('.slot-info').forEach((el) => {
      const key = el.dataset.package;
      const p = packages[key];
      if (!p) return;
      const remEl = el.querySelector('.slot-remaining');
      const totalEl = el.querySelector('.slot-total');
      const bar = el.querySelector('.slot-bar');
      const urgent = el.querySelector('.slot-urgent');
      if (remEl) remEl.textContent = p.remaining;
      if (totalEl) totalEl.textContent = p.total;
      const pct = Math.max(0, (p.remaining / p.total) * 100);
      if (bar) bar.style.width = `${pct}%`;
      if (p.remaining <= 3) {
        bar?.classList.remove('bg-accent-500');
        bar?.classList.add('bg-red-500');
        remEl?.classList.remove('text-accent-400');
        remEl?.classList.add('text-red-400');
        if (urgent) {
          urgent.classList.remove('hidden');
          urgent.classList.add('flex');
        }
      }
      if (animate && remEl) {
        remEl.classList.add('scale-125');
        setTimeout(() => remEl.classList.remove('scale-125'), 400);
      }
    });
  };
  render();

  const showToast = (msg) => {
    if (!toast || !toastText) return;
    toastText.textContent = msg;
    toast.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
    }, 3800);
  };

  // Decrement a random package every 22-55s
  const tick = () => {
    const eligible = Object.keys(packages).filter((k) => packages[k].remaining > 1);
    if (eligible.length) {
      const k = eligible[Math.floor(Math.random() * eligible.length)];
      packages[k].remaining -= 1;
      render(true);
      showToast(`방금 ${packages[k].label} 패키지 1석이 마감되었어요`);
    }
    setTimeout(tick, 22000 + Math.random() * 33000);
  };
  setTimeout(tick, 15000 + Math.random() * 10000);

  // Lead-magnet scarcity
  (() => {
    const remEl = document.getElementById('lead-remaining');
    const remBarText = document.getElementById('lead-remaining-bar-text');
    const bar = document.getElementById('lead-bar');
    const recent = document.getElementById('lead-recent');
    if (!remEl || !bar) return;
    const storedRemaining = (() => {
      try {
        const data = JSON.parse(localStorage.getItem('manspick-lead'));
        if (data && typeof data.r === 'number' && data.d === new Date().toDateString()) return data.r;
      } catch (e) {}
      return null;
    })();
    let remaining = storedRemaining !== null ? storedRemaining : 23;
    const total = 100;
    const names = ['김○○', '이○○', '박○○', '최○○', '정○○', '강○○', '조○○', '윤○○', '장○○', '임○○'];
    const mins = [1, 2, 3, 4, 5, 7, 8, 12, 15];
    const rotateRecent = () => {
      if (!recent) return;
      const name = names[Math.floor(Math.random() * names.length)];
      const mago = mins[Math.floor(Math.random() * mins.length)];
      recent.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shrink-0"></span><span>${mago}분 전 ${name}님이 방금 신청했어요</span>`;
      recent.classList.add('opacity-0');
      setTimeout(() => recent.classList.remove('opacity-0'), 120);
    };
    const render = () => {
      remEl.textContent = remaining;
      if (remBarText) remBarText.textContent = remaining;
      bar.style.width = `${(remaining / total) * 100}%`;
    };
    render();
    const tick = () => {
      if (remaining > 1) {
        remaining -= 1;
        render();
        rotateRecent();
        try { localStorage.setItem('manspick-lead', JSON.stringify({ r: remaining, d: new Date().toDateString() })); } catch (e) {}
      }
      setTimeout(tick, 28000 + Math.random() * 40000);
    };
    setTimeout(tick, 18000 + Math.random() * 14000);
    setInterval(rotateRecent, 12000 + Math.random() * 6000);

    // Phone number auto-format: 010-1234-5678
    const phoneEl = document.getElementById('lead-phone');
    if (phoneEl) {
      const format = (v) => {
        const d = v.replace(/\D/g, '').slice(0, 11);
        if (d.length < 4) return d;
        if (d.length < 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
        if (d.length < 11) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
        return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
      };
      phoneEl.addEventListener('input', (e) => {
        const el = e.target;
        const before = el.value;
        const caretEnd = el.selectionEnd === before.length;
        const formatted = format(before);
        if (formatted !== before) {
          el.value = formatted;
          if (caretEnd) el.setSelectionRange(formatted.length, formatted.length);
        }
      });
    }
  })();

  // Live viewers — fluctuate every 4-8s
  const viewerEl = document.getElementById('live-viewers');
  if (viewerEl) {
    let viewers = 23;
    const tickViewers = () => {
      const delta = Math.floor(Math.random() * 7) - 3; // -3..+3
      viewers = Math.max(12, Math.min(47, viewers + delta));
      viewerEl.textContent = viewers;
      setTimeout(tickViewers, 4000 + Math.random() * 4000);
    };
    setTimeout(tickViewers, 4000);
  }
})();

// Sticky CTA rotating text
(() => {
  const el = document.getElementById('sticky-cta-text');
  if (!el) return;
  const isMobile = window.innerWidth < 640;
  const messages = isMobile ? [
    '<span class="text-accent-400 font-semibold">호감</span> vs <span class="text-red-400 font-semibold">비호감</span>, 당신은?',
    '<span class="text-accent-400 font-semibold">첫인상</span>과 반응이 <span class="text-white font-semibold">180도</span> 바뀝니다',
    '<span class="text-accent-400 font-semibold">1,127명</span>이 변했습니다, <span class="text-white font-semibold">다음은 당신</span>',
  ] : [
    '당신의 프로필은 <span class="text-accent-400 font-semibold">호감</span>인가요 <span class="text-red-400 font-semibold">비호감</span>인가요?',
    '프로필 하나로 <span class="text-accent-400 font-semibold">첫인상</span>과 주변 반응이 <span class="text-white font-semibold">180도</span> 바뀝니다',
    '<span class="text-accent-400 font-semibold">1,127명</span>이 이미 바뀌었습니다, <span class="text-white font-semibold">다음은 당신 차례입니다</span>',
  ];
  let idx = 0;
  setInterval(() => {
    el.style.opacity = '0';
    setTimeout(() => {
      idx = (idx + 1) % messages.length;
      el.innerHTML = messages[idx];
      el.style.opacity = '1';
    }, 300);
  }, 3500);
})();

// Sticky bottom CTA + live viewers badge + floating social — show after hero, hide over lead-magnet/footer
(() => {
  const bar = document.getElementById('sticky-cta');
  const viewers = document.getElementById('live-viewers-badge');
  const floatingSocial = document.getElementById('floating-social');
  if (!bar && !viewers && !floatingSocial) return;
  const leadMagnet = document.getElementById('cta');
  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const pastHero = y > vh * 0.7;
    let overFinal = false;
    if (leadMagnet) {
      const r = leadMagnet.getBoundingClientRect();
      overFinal = r.top < vh * 0.85;
    }
    const show = pastHero && !overFinal;
    if (show) {
      bar?.classList.remove('opacity-0', 'translate-y-4', 'pointer-events-none');
      viewers?.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
      floatingSocial?.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
    } else {
      bar?.classList.add('opacity-0', 'translate-y-4', 'pointer-events-none');
      viewers?.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
      floatingSocial?.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Back to top
  const topBtn = document.getElementById('back-to-top');
  if (topBtn) {
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();

// Count-up animation
const animateCount = (el) => {
  const target = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  const separator = el.dataset.separator === 'true';
  const duration = 1800;
  const startTime = performance.now();
  const format = (val) => {
    const fixed = val.toFixed(decimals);
    if (!separator) return fixed;
    const [intPart, decPart] = fixed.split('.');
    const withComma = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart ? `${withComma}.${decPart}` : withComma;
  };
  const tick = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = format(target * eased);
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = format(target);
  };
  requestAnimationFrame(tick);
};
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      animateCount(entry.target);
      countObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.4 });
document.querySelectorAll('.count-up').forEach((el) => countObserver.observe(el));

// Portrait tile wall + cursor push-away (disabled — using static side portraits)
(() => {
  const grid = document.getElementById('portrait-grid');
  if (!grid) return;
  const POOL = Array.from({ length: 12 }, (_, i) => `images/스타일링 포트폴리오 ${i + 1}.png`);
  const getTileW = () => {
    const w = window.innerWidth;
    if (w >= 1024) return 288; // lg w-72
    if (w >= 768) return 256;  // md w-64
    return 208;                // w-52
  };
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const build = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tileW = getTileW();
    const tileH = tileW * 1.25;
    const colStep = tileW * 0.78;
    const cols = Math.ceil(vw / colStep) + 1;
    const rowStep = tileH * 0.68;
    const rows = Math.ceil((vh + tileH) / rowStep) + 1;
    grid.innerHTML = '';
    const bag = shuffle(POOL);
    const rand = (a, b) => a + Math.random() * (b - a);
    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const zig = (r % 2) * (colStep * 0.5);
        const x = c * colStep + zig - tileW * 0.35 + rand(-colStep * 0.1, colStep * 0.1);
        const y = r * rowStep - tileH * 0.3 + rand(-rowStep * 0.12, rowStep * 0.12);
        const rot = rand(-12, 12);
        const img = document.createElement('img');
        img.src = bag[k % bag.length];
        img.alt = '';
        img.className = 'portrait-tile absolute object-cover rounded-2xl shadow-2xl';
        img.style.left = `${x}px`;
        img.style.top = `${y}px`;
        img.style.width = `${tileW * 1.02}px`;
        img.style.height = `${tileH * 1.02}px`;
        img.style.opacity = '0.3';
        img.style.setProperty('--rot', `${rot}deg`);
        img.style.transform = `rotate(${rot}deg)`;
        img.style.zIndex = String(k);
        grid.appendChild(img);
        k++;
      }
    }
  };
  build();
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 200);
  });

  let rafId = null;
  let mx = -9999, my = -9999;
  const RADIUS = 280;
  const FORCE = 160;
  const apply = () => {
    rafId = null;
    const tiles = grid.querySelectorAll('.portrait-tile');
    tiles.forEach((tile) => {
      const rot = tile.style.getPropertyValue('--rot') || '0deg';
      const r = tile.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < RADIUS) {
        const t = 1 - dist / RADIUS;
        const push = t * FORCE;
        const ang = Math.atan2(dy, dx);
        tile.style.transform = `translate(${-Math.cos(ang) * push}px, ${-Math.sin(ang) * push}px) rotate(${rot})`;
      } else {
        tile.style.transform = `rotate(${rot})`;
      }
    });
  };
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(apply);
  });
  window.addEventListener('mouseleave', () => {
    mx = -9999; my = -9999;
    if (!rafId) rafId = requestAnimationFrame(apply);
  });
})();

// Team gallery modal
const teamData = {
  influencer: {
    eyebrow: 'Fashion',
    title: '인플루언서팀',
    prefix: 'team-influencer',
  },
  retouch: {
    eyebrow: 'Retouching',
    title: '보정팀',
    prefix: 'team-retouch',
  },
  hair: {
    eyebrow: 'Hair & Design',
    title: '헤어/패션디자이너팀',
    prefix: 'team-hair',
  },
};
const teamModal = document.getElementById('team-modal');
const teamModalGrid = document.getElementById('team-modal-grid');
const teamModalEyebrow = document.getElementById('team-modal-eyebrow');
const teamModalTitle = document.getElementById('team-modal-title');
const teamModalClose = document.getElementById('team-modal-close');
const teamModalBackdrop = teamModal?.querySelector('.team-modal-backdrop');

const pickRandom = (arr, n) => {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
};
const openTeamModal = (key) => {
  const data = teamData[key];
  if (!data) return;
  teamModalEyebrow.textContent = data.eyebrow;
  teamModalTitle.textContent = data.title;
  let sources;
  if (key === 'retouch') {
    const pool = Array.from({ length: 12 }, (_, i) => `images/스타일링 포트폴리오 ${i + 1}.png`);
    sources = pickRandom(pool, 9);
  } else {
    sources = Array.from({ length: 9 }, (_, i) => `images/${data.prefix}-${i + 1}.jpg`);
  }
  teamModalGrid.innerHTML = sources.map((src, i) =>
    `<div class="relative aspect-square overflow-hidden bg-zinc-900">
      <img src="${src}" alt="${data.title} 작업물 ${i + 1}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" loading="lazy" decoding="async" onerror="this.style.opacity=0.15;this.src='https://placehold.co/400x400/18181b/52525b?text=%E2%97%8B';">
    </div>`
  ).join('');
  teamModal.classList.remove('hidden');
  teamModal.classList.add('flex');
  teamModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};
const closeTeamModal = () => {
  teamModal.classList.add('hidden');
  teamModal.classList.remove('flex');
  teamModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
};
document.querySelectorAll('.team-card').forEach((card) => {
  card.addEventListener('click', () => openTeamModal(card.dataset.team));
});
teamModalClose?.addEventListener('click', closeTeamModal);
teamModalBackdrop?.addEventListener('click', closeTeamModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !teamModal.classList.contains('hidden')) closeTeamModal();
});

document.querySelectorAll('.ba-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const after = btn.querySelector('.ba-img-after');
    const tag = btn.querySelector('.ba-tag-toggle');
    const showing = after.classList.toggle('opacity-100');
    after.classList.toggle('opacity-0', !showing);
    if (tag) {
      tag.textContent = showing ? 'AFTER' : 'BEFORE';
      tag.classList.toggle('after', showing);
    }
  });
});

// Privacy checkbox → enable/disable submit button
(() => {
  const checkbox = document.getElementById('privacy-agree');
  const btn = document.getElementById('lead-submit-btn');
  if (!checkbox || !btn) return;
  checkbox.addEventListener('change', () => {
    btn.disabled = !checkbox.checked;
  });
})();

// Lead form submission → show thank-you overlay
(() => {
  const form = document.getElementById('lead-form');
  const thankyou = document.getElementById('lead-thankyou');
  if (!form || !thankyou) return;

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = document.getElementById('lead-name');
    const phone = document.getElementById('lead-phone');
    if (!name?.value.trim() || !phone?.value.trim()) {
      const empty = !name?.value.trim() ? name : phone;
      empty?.focus();
      empty?.classList.add('border-red-500');
      setTimeout(() => empty?.classList.remove('border-red-500'), 2000);
      return;
    }
    if (phone.value.replace(/\D/g, '').length < 10) {
      phone.focus();
      phone.classList.add('border-red-500');
      setTimeout(() => phone.classList.remove('border-red-500'), 2000);
      return;
    }

    // Google Forms 제출 (iframe src GET — 브라우저 직접 접속과 동일)
    const enc = encodeURIComponent;
    const gUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSc90Wm3r2-JLs0ZUNT6BNJChr2zJv4ZKUJRZbKQCMoAKA1s6Q/formResponse'
      + '?entry.779413363=' + enc(name.value.trim())
      + '&entry.2136682804=' + enc(phone.value.trim())
      + '&entry.212751070=' + enc(document.getElementById('lead-package')?.value || '')
      + '&entry.852384418=' + enc(document.getElementById('lead-purpose')?.value || '')
      + '&entry.1671617897=' + enc(document.getElementById('lead-timing')?.value || '')
      + '&submit=Submit';
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = gUrl;
    document.body.appendChild(iframe);
    setTimeout(() => iframe.remove(), 5000);

    // GA4 event
    if (typeof gtag === 'function') {
      gtag('event', 'lead_submit', {
        event_category: 'lead',
        event_label: 'landing_page_form',
      });
    }

    // 잔여 수 감소
    const remaining = document.getElementById('lead-remaining');
    if (remaining) {
      const cur = parseInt(remaining.textContent, 10);
      if (cur > 0) remaining.textContent = cur - 1;
    }

    form.classList.add('hidden');
    thankyou.classList.remove('hidden');
  });
})();

/* ── FINAL CTA 호감/비호감 토글 애니메이션 ── */
(() => {
  const el = document.getElementById('cta-toggle');
  if (!el) return;
  const states = [
    { html: '<span class="text-red-400">비호감</span>인가요?' },
    { html: '<span class="text-accent-400">호감</span>인가요?' },
  ];
  let idx = 0;
  setInterval(() => {
    el.style.opacity = '0';
    setTimeout(() => {
      idx = (idx + 1) % states.length;
      el.innerHTML = states[idx].html;
      el.style.opacity = '1';
    }, 400);
  }, 2500);
})();

/* ── FAQ 더보기 토글 ── */
(() => {
  const btn = document.getElementById('faq-toggle');
  const more = document.getElementById('faq-more');
  const text = document.getElementById('faq-toggle-text');
  const icon = document.getElementById('faq-toggle-icon');
  if (!btn || !more) return;

  let open = false;
  btn.addEventListener('click', () => {
    open = !open;
    more.classList.toggle('hidden', !open);
    text.textContent = open ? '접기' : '질문 더보기';
    icon.style.transform = open ? 'rotate(180deg)' : '';
  });
})();
