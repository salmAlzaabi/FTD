/* FTD — fx.js : تأثيرات حركة بدون لمس React
   count-up للأرقام · ripple للأزرار · إضاءة تتبع الماوس · ترتيب ظهور العناصر */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) إضاءة الكارد تتبع الماوس
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // 2) Ripple على الأزرار
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('.btn');
    if (!b || reduce) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const d = document.createElement('span');
    d.className = 'rip';
    d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(d); setTimeout(() => d.remove(), 650);
  });

  // 3) Count-up للأرقام في .stat .val
  const countUp = (el) => {
    if (el.dataset.cuRun) return;                       // يعدّ الحين، لا تعيد
    const end = parseInt(el.textContent.replace(/[^\d]/g, ''), 10);
    if (!isFinite(end) || end <= 0 || el.dataset.cu === String(end)) return;
    el.dataset.cu = String(end);
    if (reduce) return;
    el.dataset.cuRun = '1';
    const t0 = performance.now(), dur = 900;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else delete el.dataset.cuRun;
    };
    requestAnimationFrame(step);
  };

  // 4) ترتيب الظهور المتتالي (--i) للقوائم والكروت
  const stagger = (root) => {
    root.querySelectorAll('.stat-grid,.wanted-grid,.task-grid,.rail-nav,.page').forEach((g) => {
      [...g.children].forEach((ch, i) => { if (!ch.style.getPropertyValue('--i')) ch.style.setProperty('--i', Math.min(i, 14)); });
    });
    root.querySelectorAll('.stat .val').forEach(countUp);
  };

  let queued = false;
  new MutationObserver(() => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; stagger(document); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
