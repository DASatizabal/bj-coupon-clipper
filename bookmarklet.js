// BJ's Wholesale Coupon Clipper Bookmarklet
// ==========================================
// Clips all available digital coupons on bjs.com/myCoupons with one click.
// Works on PC Chrome and Android Chrome.
//
// Usage:
//   1. Navigate to https://www.bjs.com/myCoupons and log in
//   2. Activate this bookmarklet (click bookmark or paste into console)
//   3. Watch the progress overlay — it handles everything automatically
//
// The minified version of this file is embedded in index.html for installation.

(async function BJCouponClipper() {
  'use strict';

  // ── Guard: prevent double-execution ──
  if (window.__bjClipperRunning) {
    alert("BJ's Coupon Clipper is already running!");
    return;
  }
  window.__bjClipperRunning = true;

  // ── Guard: verify we're on BJ's ──
  if (!location.hostname.includes('bjs.com')) {
    alert('Please navigate to bjs.com/myCoupons first.');
    window.__bjClipperRunning = false;
    return;
  }

  // ── Configuration ──
  const CLICK_DELAY_MIN = 555;    // min ms between coupon clicks
  const CLICK_DELAY_MAX = 707;    // max ms between coupon clicks (randomized)
  const SCROLL_DELAY = 300;       // ms pause after each scroll step
  const SCROLL_STEP = 1000;       // px per scroll increment
  const STABLE_THRESHOLD = 2;     // consecutive stable counts = done scrolling
  const MAX_SCROLL_MS = 20000;    // 20s max for scroll phase
  const MAX_PASSES = 3;           // retry passes over buttons

  // ── Selectors (multi-fallback — BJ's changes their DOM frequently) ──
  const CLIP_SELECTORS = [
    '[data-auto-data="coupon_ClipToCard"]',
    '[name="clipToCard"]',
    '[data-automation-id="clipCoupon"]',
    '.clip-coupon-btn',
    '.coupon-clip-btn',
  ];
  const COUNT_SELECTOR = '[data-auto-data="coupon_categoryFilteredCouponCnt"]';

  // ── Helpers ──
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const randomDelay = () => CLICK_DELAY_MIN + Math.random() * (CLICK_DELAY_MAX - CLICK_DELAY_MIN);

  function findClipButtons() {
    for (const sel of CLIP_SELECTORS) {
      const btns = document.querySelectorAll(sel);
      if (btns.length > 0) return { list: [...btns], sel };
    }
    // Text-content fallback: find buttons whose text matches clip-related labels
    const textBtns = [...document.querySelectorAll('button')].filter(b => {
      const t = b.textContent.trim().toLowerCase();
      return t === 'clip' || t === 'clip coupon' || t === 'clip to card';
    });
    return { list: textBtns, sel: textBtns.length ? 'text-match' : null };
  }

  function getTotalCount() {
    const el = document.querySelector(COUNT_SELECTOR);
    if (el) {
      const m = el.textContent.match(/(\d+)/);
      if (m) return +m[1];
    }
    return null;
  }

  // ── Progress UI Overlay ──
  let cancelled = false;

  // Remove any leftover overlay from a previous run
  const old = document.getElementById('__bj-clipper-overlay');
  if (old) old.remove();

  const overlay = document.createElement('div');
  overlay.id = '__bj-clipper-overlay';
  overlay.style.cssText = [
    'position:fixed', 'bottom:20px', 'right:20px', 'width:320px',
    'background:#1a1a2e', 'color:#eee', 'border-radius:12px',
    'padding:16px', 'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
    'font-size:14px', 'z-index:999999', 'box-shadow:0 8px 32px rgba(0,0,0,0.3)',
    'line-height:1.5',
  ].join(';');

  overlay.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <strong style="font-size:15px">BJ's Coupon Clipper</strong>
      <button id="__bj-clipper-cancel" style="
        background:none;border:none;color:#888;font-size:20px;cursor:pointer;
        padding:0 4px;line-height:1
      ">&times;</button>
    </div>
    <div id="__bj-clipper-status" style="margin-bottom:6px;color:#ccc">Initializing...</div>
    <div id="__bj-clipper-progress" style="margin-bottom:8px;font-weight:600;display:none"></div>
    <div style="background:#333;border-radius:6px;height:8px;overflow:hidden;margin-bottom:6px">
      <div id="__bj-clipper-bar" style="
        background:#e21836;height:100%;width:0%;border-radius:6px;
        transition:width 0.3s ease
      "></div>
    </div>
    <div id="__bj-clipper-selector" style="font-size:11px;color:#666;display:none"></div>
  `;
  document.body.appendChild(overlay);

  const statusEl = document.getElementById('__bj-clipper-status');
  const progressEl = document.getElementById('__bj-clipper-progress');
  const barEl = document.getElementById('__bj-clipper-bar');
  const selectorEl = document.getElementById('__bj-clipper-selector');
  const cancelBtn = document.getElementById('__bj-clipper-cancel');

  cancelBtn.addEventListener('click', () => { cancelled = true; });

  function setStatus(text) { statusEl.textContent = text; }

  function setProgress(n, total) {
    progressEl.style.display = 'block';
    progressEl.textContent = n + ' of ' + total + ' clipped';
    barEl.style.width = Math.min(100, Math.round((n / total) * 100)) + '%';
  }

  function showDone(clipped, skipped, failed) {
    statusEl.innerHTML = '<span style="color:#4ade80">&#10004;</span> Done!';
    progressEl.style.display = 'block';
    let msg = clipped + ' coupon' + (clipped !== 1 ? 's' : '') + ' clipped';
    if (skipped > 0) msg += ', ' + skipped + ' skipped';
    if (failed > 0) msg += ', ' + failed + ' failed';
    progressEl.textContent = msg;
    barEl.style.width = '100%';
    barEl.style.background = '#4ade80';
    cancelBtn.textContent = '\u2715';
    cancelBtn.onclick = () => overlay.remove();
  }

  function showError(msg) {
    statusEl.innerHTML = '<span style="color:#f87171">&#10008;</span> ' + msg;
    barEl.style.width = '100%';
    barEl.style.background = '#f87171';
    cancelBtn.textContent = '\u2715';
    cancelBtn.onclick = () => overlay.remove();
  }

  try {
    // ── Phase 1: Scroll to load all coupons ──
    setStatus('Scrolling to load all coupons...');
    let prevCount = 0;
    let stableN = 0;
    const t0 = Date.now();

    while (stableN < STABLE_THRESHOLD && !cancelled) {
      if (Date.now() - t0 > MAX_SCROLL_MS) {
        setStatus('Scroll timeout \u2014 proceeding with loaded coupons');
        break;
      }
      window.scrollBy({ top: SCROLL_STEP, behavior: 'smooth' });
      await sleep(SCROLL_DELAY);

      const cur = findClipButtons().list.length;
      if (cur === prevCount) {
        stableN++;
      } else {
        stableN = 0;
        prevCount = cur;
      }
      setStatus('Loading coupons... (' + cur + ' found)');
    }

    // Scroll back to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await sleep(500);

    if (cancelled) {
      setStatus('Cancelled');
      window.__bjClipperRunning = false;
      return;
    }

    // ── Phase 2: Clip all coupons ──
    let clipped = 0;
    let skipped = 0;
    let failed = 0;

    for (let pass = 0; pass < MAX_PASSES && !cancelled; pass++) {
      const { list, sel } = findClipButtons();
      if (list.length === 0) break;

      if (pass === 0 && sel) {
        selectorEl.style.display = 'block';
        selectorEl.textContent = 'Selector: ' + sel;
      }

      const total = getTotalCount() || (clipped + list.length);

      for (let i = 0; i < list.length; i++) {
        if (cancelled) break;

        const btn = list[i];

        // Skip if button is no longer in the DOM or is disabled
        if (!document.body.contains(btn) || btn.disabled ||
            btn.getAttribute('aria-disabled') === 'true') {
          skipped++;
          continue;
        }

        // Scroll button into view
        btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await sleep(150);

        // Click with fallback
        try {
          btn.click();
          clipped++;
        } catch (_) {
          try {
            btn.dispatchEvent(new MouseEvent('click', {
              bubbles: true, cancelable: true, view: window,
            }));
            clipped++;
          } catch (__) {
            failed++;
          }
        }

        setProgress(clipped, total);
        setStatus('Clipping coupon ' + clipped + ' of ' + total + '...');
        await sleep(randomDelay());
      }

      // Pause before retry pass to let the DOM settle
      if (pass < MAX_PASSES - 1) await sleep(2000);
    }

    // ── Phase 3: Results ──
    if (cancelled) {
      showDone(clipped, skipped, failed);
      statusEl.innerHTML = '<span style="color:#facc15">&#9632;</span> Stopped early';
    } else if (clipped === 0 && failed === 0) {
      showError('No coupons to clip. All may already be clipped, or the page layout changed.');
      // Diagnostic info for troubleshooting selector changes
      console.log('[BJ Clipper] Diagnostics:');
      console.log('  URL:', location.href);
      console.log('  Total <button> elements:', document.querySelectorAll('button').length);
      const sample = [...document.querySelectorAll('button')].slice(0, 5);
      sample.forEach((b, i) => {
        console.log('  Button ' + i + ':', b.textContent.trim().substring(0, 60),
          '| classes:', b.className, '| name:', b.name,
          '| data-auto-data:', b.getAttribute('data-auto-data'));
      });
    } else {
      showDone(clipped, skipped, failed);
    }

  } catch (err) {
    showError('Error: ' + err.message);
    console.error('[BJ Clipper] Error:', err);
  } finally {
    window.__bjClipperRunning = false;
  }

})();
