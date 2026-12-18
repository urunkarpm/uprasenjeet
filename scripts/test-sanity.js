import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const htmlPath = path.join(rootDir, 'index.html');

test('Portfolio Sanity & Quality Assurance Suite', async (t) => {
  assert.ok(fs.existsSync(htmlPath), 'index.html should exist');
  const htmlContent = fs.readFileSync(htmlPath, 'utf8');

  await t.test('Primary Navigation Target Sections Exist', () => {
    const requiredIds = ['welcome', 'work', 'about', 'certifications', 'contact'];
    for (const id of requiredIds) {
      assert.ok(
        htmlContent.includes(`id="${id}"`),
        `HTML must contain element with id="${id}"`
      );
    }
  });

  await t.test('Content-Security-Policy Meta Tag is Secure', () => {
    const cspMatch = htmlContent.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(cspMatch, 'CSP meta tag should exist');
    const cspContent = cspMatch[1];
    
    // Check that script-src does not allow unsafe-inline
    const scriptSrcMatch = cspContent.match(/script-src\s+([^;]+)/i);
    assert.ok(scriptSrcMatch, 'script-src directive should exist in CSP');
    assert.ok(
      !scriptSrcMatch[1].includes("'unsafe-inline'"),
      'script-src should NOT allow \'unsafe-inline\''
    );
  });

  await t.test('No Inline Event Handlers in HTML', () => {
    const inlineHandlerRegex = /\son[a-z]+=/i;
    assert.equal(
      inlineHandlerRegex.test(htmlContent),
      false,
      'HTML should not contain inline event handlers like onload=, onclick=, etc.'
    );
  });

  await t.test('All External Links Include rel="noopener noreferrer"', () => {
    const linkRegex = /<a\s+[^>]*target="_blank"[^>]*>/gi;
    let match;
    while ((match = linkRegex.exec(htmlContent)) !== null) {
      const linkTag = match[0];
      assert.ok(
        linkTag.includes('rel="noopener noreferrer"') || linkTag.includes('rel="noreferrer noopener"'),
        `Target _blank link missing rel="noopener noreferrer": ${linkTag}`
      );
    }
  });

  await t.test('Img Tags Have Alt Attributes', () => {
    const imgRegex = /<img\s+[^>]*>/gi;
    let match;
    while ((match = imgRegex.exec(htmlContent)) !== null) {
      const imgTag = match[0];
      assert.ok(
        imgTag.includes('alt='),
        `img tag missing alt attribute: ${imgTag}`
      );
    }
  });

  await t.test('Clean logo intro replaces the QA repair simulation', () => {
    const introCssPath = path.join(rootDir, 'assets', 'css', 'components', 'intro.css');
    const introJsPath = path.join(rootDir, 'assets', 'js', 'modules', 'intro.js');
    assert.ok(fs.existsSync(introCssPath), 'intro.css should exist');
    assert.ok(fs.existsSync(introJsPath), 'intro.js should exist');
    assert.ok(htmlContent.includes('id="site-intro"'), 'HTML must include the intro reveal layer');
    assert.ok(htmlContent.includes('class="intro-pending"'), 'HTML must start in the intro state');
    assert.ok(!htmlContent.includes('qa-top-banner'), 'QA staging banner must be removed');
    assert.ok(!htmlContent.includes('qa-console-hud'), 'QA repair console must be removed');
    assert.ok(!htmlContent.includes('qa-modal-overlay'), 'QA completion modal must be removed');
    assert.ok(!htmlContent.includes('data-qa-stage'), 'QA stage state must be removed');
    const mainJsContent = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'main.js'), 'utf8');
    assert.ok(mainJsContent.includes('initIntro'), 'main.js must initialize the logo intro');
  });
  await t.test('Web Animation Enhancements Specifications', async (st) => {
    const cssPath = path.join(rootDir, 'assets', 'css', 'components', 'components.css');
    const themeJsPath = path.join(rootDir, 'assets', 'js', 'modules', 'theme.js');
    const animJsPath = path.join(rootDir, 'assets', 'js', 'modules', 'animations.js');

    assert.ok(fs.existsSync(cssPath), 'components.css should exist');
    assert.ok(fs.existsSync(themeJsPath), 'theme.js should exist');
    assert.ok(fs.existsSync(animJsPath), 'animations.js should exist');

    const cssContent = fs.readFileSync(cssPath, 'utf8');
    const themeJsContent = fs.readFileSync(themeJsPath, 'utf8');
    const animJsContent = fs.readFileSync(animJsPath, 'utf8');

    await st.test('1. Scroll Progress Bar Element and CSS', () => {
      assert.ok(htmlContent.includes('id="scroll-progress"'), 'HTML must contain id="scroll-progress"');
      assert.ok(cssContent.includes('.scroll-progress'), 'CSS must contain .scroll-progress rule');
      assert.ok(cssContent.includes('animation-timeline: scroll(root block);'), 'CSS must use animation-timeline: scroll()');
    });

    await st.test('2. View Transitions API Theme Toggle', () => {
      assert.ok(themeJsContent.includes('startViewTransition'), 'theme.js must use startViewTransition');
      assert.ok(cssContent.includes('::view-transition-old(root)'), 'CSS must contain ::view-transition-old(root)');
      assert.ok(cssContent.includes('::view-transition-new(root)'), 'CSS must contain ::view-transition-new(root)');
    });

    await st.test('3. Bento Grid Fast Hover Acceleration', () => {
      assert.ok(cssContent.includes('.project-card'), 'CSS must contain .project-card rule');
      assert.ok(cssContent.includes('box-shadow'), 'CSS must use hardware-accelerated box-shadow hover state');
    });

    await st.test('4. Text Scramble Matrix Effect Removed Site-Wide', () => {
      assert.ok(!animJsContent.includes('data-scramble'), 'animations.js must not run text scramble');
      assert.ok(!htmlContent.includes('data-scramble'), 'HTML must not contain data-scramble attributes');
    });
  });

  await t.test('Runtime diagnostics do not report fabricated quality scores', () => {
    const footer = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'footer.js'), 'utf8');
    assert.ok(!footer.includes('0 Defects Found'), 'Diagnostics must not hardcode zero defects');
    assert.ok(!footer.includes('Quality Score: 100/100'), 'Diagnostics must not hardcode a perfect score');
    assert.ok(footer.includes('Theme & Browser State Validation'), 'State checks should validate observable browser state');
    assert.ok(footer.includes('Interactive Target Size Audit'), 'Target audit should report measured dimensions');
  });

  await t.test('Interactive modules avoid obsolete QA stage gates', () => {
    const dots = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'dots-canvas.js'), 'utf8');
    const popup = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'pingpin-popup.js'), 'utf8');
    assert.ok(!dots.includes('qaStage'), 'Canvas should not depend on removed QA stages');
    assert.ok(!popup.includes('qaStage'), 'Spotlight should not depend on removed QA stages');
  });

  await t.test('Clipboard helper reports failures and supports fallback', () => {
    const utils = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'utils.js'), 'utf8');
    assert.ok(utils.includes('fallbackCopyText'), 'Clipboard fallback should exist');
    assert.ok(utils.includes('failureText'), 'Clipboard failure should be surfaced');
  });

  await t.test('Toolbelt implements pointer-based dragging', () => {
    const toolbelt = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'toolbelt.js'), 'utf8');
    assert.ok(toolbelt.includes("addEventListener('pointermove'"), 'Toolbelt should respond to pointer movement');
    assert.ok(toolbelt.includes('track.style.translate'), 'Dragging should visibly move the track');
  });

  await t.test('Typography Configuration (Open Sans & Peace Sans)', () => {
    const varsPath = path.join(rootDir, 'assets', 'css', 'base', 'variables.css');
    const compPath = path.join(rootDir, 'assets', 'css', 'components', 'components.css');
    const fontWoff2Path = path.join(rootDir, 'assets', 'fonts', 'peace-sans-latin-400-normal.woff2');

    assert.ok(fs.existsSync(varsPath), 'variables.css should exist');
    assert.ok(fs.existsSync(fontWoff2Path), 'Peace Sans woff2 font file must exist locally');

    const varsContent = fs.readFileSync(varsPath, 'utf8');
    const compContent = fs.readFileSync(compPath, 'utf8');

    // Page font is Open Sans
    assert.ok(htmlContent.includes('family=Open+Sans'), 'HTML must load Open Sans from Google Fonts');
    assert.ok(varsContent.includes("--font-sans: 'Open Sans'"), "variables.css must set --font-sans to 'Open Sans'");

    // Peace Sans is loaded and applied as display font for major headlines
    assert.ok(varsContent.includes("font-family: 'Peace Sans'"), "variables.css must define @font-face for 'Peace Sans'");
    assert.ok(varsContent.includes("--font-display: 'Peace Sans'"), "variables.css must set --font-display to 'Peace Sans'");
    assert.ok(compContent.includes('var(--font-display)'), 'components.css must apply var(--font-display) to major headlines');
  });
});


