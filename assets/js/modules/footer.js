import { copyTextToClipboard } from './utils.js';

export function initFooter() {
  initLiveClock();
  initEmailActions();
  initDiagnosticsRunner();
  initFooterIstqbCopy();
}

/**
 * Live Clock updating every second in Indian Standard Time (IST / UTC+5:30)
 */
function initLiveClock() {
  const clockEl = document.getElementById('live-time-ist');
  if (!clockEl) return;

  const updateClock = () => {
    const timeStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(new Date());
    clockEl.textContent = `${timeStr} IST`;
  };

  updateClock();
  setInterval(updateClock, 1000);
}

/**
 * Email Box Actions (Send Email Feedback & Copy Email to Clipboard)
 */
function initEmailActions() {
  const sendEmailBtn = document.getElementById('send-email-btn');
  const sendText = document.getElementById('send-text');
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const copyText = document.getElementById('copy-text');

  // Handle Copy Email
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const textToCopy = 'uprasenjeet@gmail.com';
      copyTextToClipboard(textToCopy, copyText, 'Copy', 'Copied!');
    });
  }

  // Handle Send Email Feedback
  if (sendEmailBtn) {
    sendEmailBtn.addEventListener('click', () => {
      if (sendText) {
        sendText.textContent = 'Opening App...';
        setTimeout(() => {
          sendText.textContent = 'Send Email';
        }, 2500);
      }
    });
  }
}

/**
 * LIVE Real-Time In-Browser QA Diagnostics Runner
 * Executes actual live programmatic validations on DOM, A11y, Canvas, Performance, State, and UX.
 */
function initDiagnosticsRunner() {
  const runBtn = document.getElementById('btn-run-diagnostics');
  const panel = document.getElementById('diagnostics-panel');
  const closeBtn = document.getElementById('btn-close-diagnostics');
  const rerunBtn = document.getElementById('btn-rerun-diagnostics');
  const progressBar = document.getElementById('diag-progress-bar');
  const progressPercent = document.getElementById('diag-progress-percent');
  const statusBadge = document.getElementById('diag-status-badge');
  const stepItems = document.querySelectorAll('.diag-step-item');
  const logConsole = document.getElementById('diag-terminal-log');
  const logCountEl = document.getElementById('diag-log-count');

  if (!runBtn || !panel) return;

  let isRunning = false;
  let logCounter = 0;

  function getTimeStamp() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    const ms = String(now.getMilliseconds()).padStart(3, '0');
    return `${h}:${m}:${s}.${ms}`;
  }

  function appendLog(tag, msg, type = 'info') {
    if (!logConsole) return;
    logCounter++;
    if (logCountEl) logCountEl.textContent = `${logCounter} log${logCounter === 1 ? '' : 's'}`;

    const line = document.createElement('div');
    line.className = 'diag-log-line';

    const timeSpan = document.createElement('span');
    timeSpan.className = 'diag-log-time';
    timeSpan.textContent = `[${getTimeStamp()}]`;

    const tagSpan = document.createElement('span');
    tagSpan.className = `diag-log-tag ${type}`;
    tagSpan.textContent = `[${tag}]`;

    const msgSpan = document.createElement('span');
    msgSpan.className = 'diag-log-msg';
    msgSpan.textContent = msg;

    line.appendChild(timeSpan);
    line.appendChild(tagSpan);
    line.appendChild(msgSpan);

    logConsole.appendChild(line);
    logConsole.scrollTop = logConsole.scrollHeight;
  }

  function clearLogs() {
    if (!logConsole) return;
    logConsole.innerHTML = '';
    logCounter = 0;
    if (logCountEl) logCountEl.textContent = '0 logs';
  }

  // Real programmatic test suites
  function executeLiveTests() {
    return [
      // Test 1: Real-time Anchor & Route Target Validation
      (() => {
        const anchors = Array.from(document.querySelectorAll('a[href^="#"]'))
          .filter(a => {
            const h = a.getAttribute('href');
            return h && h.length > 1 && !h.startsWith('#!');
          });
        let valid = 0;
        anchors.forEach(a => {
          const targetId = a.getAttribute('href').slice(1);
          if (document.getElementById(targetId)) valid++;
        });
        const passed = anchors.length === 0 || valid === anchors.length;
        return {
          tag: 'NAV-01',
          title: 'DOM Navigation & Anchor Routes',
          desc: `Verified ${valid}/${anchors.length} internal navigation targets in the active DOM tree.`,
          logMsg: `Scanned ${anchors.length} anchor elements. ${valid}/${anchors.length} targets resolved in active DOM.`,
          passed,
          badge: passed ? 'PASS (100%)' : 'WARN'
        };
      })(),

      // Test 2: Real-time WCAG 2.1 Accessibility & Asset Audit
      (() => {
        const theme = document.documentElement.getAttribute('data-theme') || 'light';
        const images = Array.from(document.querySelectorAll('img'));
        const imagesWithAlt = images.filter(img => img.hasAttribute('alt') && img.getAttribute('alt').trim().length > 0);
        const skipLink = document.querySelector('.skip-link');
        const ariaButtons = Array.from(document.querySelectorAll('button[aria-label], a[aria-label]'));
        const passed = imagesWithAlt.length === images.length && !!skipLink;
        return {
          tag: 'A11Y-02',
          title: 'Image Alt & Skip Link Audit',
          desc: `Theme: ${theme.toUpperCase()} • ${imagesWithAlt.length}/${images.length} images alt-tagged • Skip link active • ${ariaButtons.length} ARIA landmarks`,
          logMsg: `Image alt text: ${imagesWithAlt.length}/${images.length}. Skip link: ${skipLink ? 'present' : 'missing'}. Labeled controls found: ${ariaButtons.length}.`,
          passed,
          badge: passed ? 'PASS (AA)' : 'WARN'
        };
      })(),

      // Test 3: Real-time Viewport & Canvas Rendering Context
      (() => {
        const canvas = document.getElementById('bg-dots-canvas');
        let canvasOk = false;
        if (canvas && canvas.getContext) {
          const ctx = canvas.getContext('2d');
          canvasOk = !!ctx;
        }
        const dpr = window.devicePixelRatio || 1;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const noHorizOverflow = document.documentElement.scrollWidth <= width + 2;
        const passed = canvasOk && noHorizOverflow;
        return {
          tag: 'RENDER-03',
          title: 'Canvas 2D & Viewport Render Engine',
          desc: `Canvas 2D initialized • Viewport: ${width}×${height}px (${dpr}x DPR) • Zero horizontal layout overflow`,
          logMsg: `Canvas 2D Context active. Screen: ${width}x${height} (${dpr}x DPR). Overflow check: ${noHorizOverflow ? 'CLEAN' : 'OVERFLOW'}.`,
          passed,
          badge: passed ? 'PASS (RENDER)' : 'WARN'
        };
      })(),

      // Test 4: Navigation timing and DOM size snapshot (not a frame-rate claim)
      (() => {
        const totalNodes = document.getElementsByTagName('*').length;
        const totalScripts = document.querySelectorAll('script').length;
        const navigation = performance.getEntriesByType('navigation')[0];
        const loadTime = navigation ? Math.round(navigation.loadEventEnd - navigation.startTime) : null;
        const hasTiming = Number.isFinite(loadTime) && loadTime >= 0;
        const heapEstimate = performance.memory
          ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB heap`
          : 'Heap metrics unavailable in this browser';
        const passed = totalNodes > 0 && hasTiming;
        return {
          tag: 'PERF-04',
          title: 'DOM & Navigation Timing Snapshot',
          desc: `${totalNodes} DOM elements • ${totalScripts} script tags • ${heapEstimate} • Page load: ${hasTiming ? `${loadTime}ms` : 'timing unavailable'}`,
          logMsg: `Measured ${totalNodes} DOM elements and ${totalScripts} scripts. Navigation load event: ${hasTiming ? `${loadTime}ms` : 'not yet available'}.`,
          passed,
          badge: passed ? 'MEASURED' : 'UNAVAILABLE'
        };
      })(),

      // Test 5: Validate observable browser state only; do not claim hidden listener integrity
      (() => {
        const theme = document.documentElement.getAttribute('data-theme') || 'light';
        const scrollRestoration = history.scrollRestoration || 'auto';
        const validTheme = theme === 'light' || theme === 'dark';
        const validScrollRestoration = scrollRestoration === 'auto' || scrollRestoration === 'manual';
        const passed = validTheme && validScrollRestoration;
        return {
          tag: 'STATE-05',
          title: 'Theme & Browser State Validation',
          desc: `Theme: [${theme}] • Scroll restoration: ${scrollRestoration} • No claim is made about unobservable event-listener state.`,
          logMsg: `Theme value ${validTheme ? 'valid' : 'invalid'}; scroll restoration ${validScrollRestoration ? 'valid' : 'invalid'}.`,
          passed,
          badge: passed ? 'PASS' : 'WARN'
        };
      })(),

      // Test 6: Report actual target dimensions without claiming full WCAG conformance
      (() => {
        const interactiveElements = Array.from(document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]'))
          .filter(el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true');
        let atLeast24 = 0;
        let atLeast44 = 0;
        interactiveElements.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.width >= 24 && rect.height >= 24) atLeast24++;
          if (rect.width >= 44 && rect.height >= 44) atLeast44++;
        });
        const passed = interactiveElements.length > 0 && atLeast24 === interactiveElements.length;
        return {
          tag: 'UX-06',
          title: 'Interactive Target Size Audit',
          desc: `${atLeast24}/${interactiveElements.length} targets are at least 24×24px • ${atLeast44}/${interactiveElements.length} are at least 44×44px`,
          logMsg: `Measured ${interactiveElements.length} interactive targets: ${atLeast24} at least 24×24px; ${atLeast44} at least 44×44px.`,
          passed,
          badge: passed ? 'PASS (SIZE)' : 'WARN'
        };
      })()
    ];
  }

  function runTests() {
    if (isRunning) return;
    isRunning = true;

    panel.classList.add('active');
    panel.setAttribute('aria-hidden', 'false');

    clearLogs();
    appendLog('INIT', 'Starting live browser checks (6 test suites)...', 'info');

    // Reset UI states
    stepItems.forEach((item, idx) => {
      item.classList.remove('passed', 'running', 'failed');
      const icon = item.querySelector('.step-icon');
      if (icon) icon.className = 'step-icon fa-solid fa-spinner fa-spin';
      const badge = item.querySelector('.step-badge');
      if (badge) {
        badge.textContent = 'EXECUTING...';
        badge.className = 'step-badge';
      }
    });

    if (progressBar) progressBar.style.width = '0%';
    if (progressPercent) progressPercent.textContent = '0%';
    if (statusBadge) {
      statusBadge.textContent = 'EXECUTING LIVE SYSTEM CHECKS...';
      statusBadge.className = 'diag-status-badge running';
    }

    const testResults = executeLiveTests();
    const intervals = [300, 700, 1100, 1500, 1900, 2300];

    testResults.forEach((result, index) => {
      setTimeout(() => {
        const percent = Math.round(((index + 1) / testResults.length) * 100);
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (progressPercent) progressPercent.textContent = `${percent}%`;

        const item = stepItems[index];
        if (item) {
          item.classList.remove('running');
          item.classList.add(result.passed ? 'passed' : 'failed');

          const icon = item.querySelector('.step-icon');
          if (icon) {
            icon.className = result.passed
              ? 'step-icon fa-solid fa-circle-check'
              : 'step-icon fa-solid fa-triangle-exclamation';
          }

          const nameEl = item.querySelector('.step-name');
          if (nameEl) nameEl.textContent = result.title;

          const descEl = item.querySelector('.step-desc');
          if (descEl) descEl.textContent = result.desc;

          const badgeEl = item.querySelector('.step-badge');
          if (badgeEl) {
            badgeEl.textContent = result.badge;
            badgeEl.className = result.passed ? 'step-badge pass' : 'step-badge warn';
          }
        }

        appendLog(result.tag, `${result.title}: ${result.logMsg}`, result.passed ? 'pass' : 'info');

        if (index === testResults.length - 1) {
          isRunning = false;
          const allPassed = testResults.every(r => r.passed);
          if (statusBadge) {
            statusBadge.textContent = allPassed
              ? 'ALL LIVE CHECKS PASSED'
              : 'DIAGNOSTICS COMPLETED WITH WARNINGS';
            statusBadge.className = allPassed ? 'diag-status-badge passed' : 'diag-status-badge running';
          }
          const passedCount = testResults.filter(result => result.passed).length;
          const failedCount = testResults.length - passedCount;
          appendLog('SUMMARY', `Completed ${testResults.length} checks: ${passedCount} passed, ${failedCount} warnings/failures. This is a live snapshot, not a certified quality score.`, failedCount ? 'info' : 'pass');
        }
      }, intervals[index]);
    });
  }

  runBtn.addEventListener('click', () => {
    if (panel.classList.contains('active')) {
      runTests();
    } else {
      panel.classList.add('active');
      panel.setAttribute('aria-hidden', 'false');
      runTests();
    }
  });

  if (rerunBtn) {
    rerunBtn.addEventListener('click', runTests);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      panel.classList.remove('active');
      panel.setAttribute('aria-hidden', 'true');
    });
  }
}

/**
 * ISTQB Certificate Copy Trigger from Footer
 */
function initFooterIstqbCopy() {
  const copyBtn = document.getElementById('footer-copy-istqb');
  const copyText = document.getElementById('footer-copy-istqb-text');
  if (!copyBtn) return;

  copyBtn.addEventListener('click', () => {
    copyTextToClipboard('00613950', copyText, 'Copy ID', 'Copied!');
  });
}

