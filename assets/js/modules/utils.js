/* ==========================================================================
   BLUEPRINT STUDIO — GENERAL UTILITIES MODULE
   ========================================================================== */

function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    textarea.remove();
  }
  return copied;
}

export async function copyTextToClipboard(text, textElement, defaultText, successText = 'Copied!', failureText = 'Copy failed') {
  let copied = false;

  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(String(text));
      copied = true;
    } else {
      copied = fallbackCopyText(String(text));
    }
  } catch {
    copied = fallbackCopyText(String(text));
  }

  if (textElement) {
    textElement.textContent = copied ? successText : failureText;
    window.setTimeout(() => {
      if (textElement.textContent === successText || textElement.textContent === failureText) {
        textElement.textContent = defaultText;
      }
    }, 2000);
  }

  return copied;
}

export function initUtils() {
  // ISTQB Certificate Copy Button (Credentials Section)
  const copyCertBtn = document.getElementById('copy-istqb-btn');
  const copyCertText = document.getElementById('copy-cert-text');
  const certIdNum = document.getElementById('istqb-cert-id');
  if (copyCertBtn) {
    copyCertBtn.addEventListener('click', () => {
      const certId = certIdNum ? certIdNum.textContent.trim() : '00613950';
      copyTextToClipboard(certId, copyCertText, 'Copy ID');
    });
  }

  // Dynamic Footer Year
  const yearSpan = document.getElementById('year-span');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }
}
