/* ==========================================================================
   BLUEPRINT STUDIO — MAIN APPLICATION ENTRY POINT
   ========================================================================== */

import { initTheme } from './modules/theme.js?v=1.0.1';
import { initNavigation } from './modules/navigation.js';
import { initAiAnimator } from './modules/ai-animator.js';
import { initToolbelt } from './modules/toolbelt.js';
import { initDotsCanvas } from './modules/dots-canvas.js';
import { initUtils } from './modules/utils.js';
import { initAnimations } from './modules/animations.js';
import { initFooter } from './modules/footer.js';
import { initPingpinPopup } from './modules/pingpin-popup.js';
import { initIntro } from './modules/intro.js?v=1.0.3';
import { initSnowfall } from './modules/snowfall.js?v=1.0.0';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initIntro();
  initNavigation();
  initAiAnimator();
  initToolbelt();
  initDotsCanvas();
  initUtils();
  initAnimations();
  initFooter();
  initPingpinPopup();
  initSnowfall();
});
