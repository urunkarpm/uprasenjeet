import { copyTextToClipboard } from './utils.js';

export function initFooter() {
  initLiveClock();
  initEmailActions();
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
