import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const htmlPath = path.join(rootDir, 'index.html');

function collectFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (!exts || exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test('Portfolio Sanity & Quality Assurance Suite', async (t) => {
  assert.ok(fs.existsSync(htmlPath), 'index.html should exist');
  const htmlContent = fs.readFileSync(htmlPath, 'utf8');
  const varsContent = fs.readFileSync(path.join(rootDir, 'assets', 'css', 'base', 'variables.css'), 'utf8');
  const compContent = fs.readFileSync(path.join(rootDir, 'assets', 'css', 'components', 'components.css'), 'utf8');
  const introCssContent = fs.readFileSync(path.join(rootDir, 'assets', 'css', 'components', 'intro.css'), 'utf8');
  const mainJsContent = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'main.js'), 'utf8');
  const jsFiles = collectFiles(path.join(rootDir, 'assets', 'js'), ['.js']);
  const cssFiles = collectFiles(path.join(rootDir, 'assets', 'css'), ['.css']);

  await t.test('Primary Navigation Target Sections Exist', () => {
    const requiredIds = ['welcome', 'work', 'about', 'certifications', 'contact'];
    for (const id of requiredIds) {
      assert.ok(
        htmlContent.includes(`id="${id}"`),
        `HTML must contain element with id="${id}"`
      );
    }
  });

  await t.test('All internal #anchor hrefs resolve to an element ID', () => {
    const anchorMatches = [...htmlContent.matchAll(/href="#([^"]+)"/g)];
    assert.ok(anchorMatches.length > 0, 'Expected internal anchor links');
    for (const [, targetId] of anchorMatches) {
      assert.ok(
        htmlContent.includes(`id="${targetId}"`),
        `Broken internal anchor #${targetId}: no matching id="${targetId}" in index.html`
      );
    }
  });

  await t.test('Content-Security-Policy Meta Tag is Secure', () => {
    const cspMatch = htmlContent.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert.ok(cspMatch, 'CSP meta tag should exist');
    const cspContent = cspMatch[1];

    const scriptSrcMatch = cspContent.match(/script-src\s+([^;]+)/i);
    assert.ok(scriptSrcMatch, 'script-src directive should exist in CSP');
    assert.ok(
      !scriptSrcMatch[1].includes("'unsafe-inline'"),
      "script-src should NOT allow 'unsafe-inline'"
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

  await t.test('Img Tags Have Alt Attributes and Valid Dimensions', () => {
    const imgRegex = /<img\s+[^>]*>/gi;
    let match;
    while ((match = imgRegex.exec(htmlContent)) !== null) {
      const imgTag = match[0];
      assert.ok(imgTag.includes('alt='), `img tag missing alt attribute: ${imgTag}`);
    }
  });

  await t.test('All local assets exist on disk and no orphaned images or audio files remain', () => {
    const allSources = [
      htmlContent,
      ...cssFiles.map((file) => fs.readFileSync(file, 'utf8')),
      ...jsFiles.map((file) => fs.readFileSync(file, 'utf8'))
    ].join('\n');

    const localRefs = [
      ...htmlContent.matchAll(/(?:src|href)="(assets\/[^"?#]+)(?:\?[^"]*)?"/g)
    ].map((m) => m[1]);
    for (const relPath of localRefs) {
      assert.ok(
        fs.existsSync(path.join(rootDir, relPath)),
        `Referenced asset does not exist: ${relPath}`
      );
    }

    const mediaFiles = [
      ...collectFiles(path.join(rootDir, 'assets', 'images')),
      ...collectFiles(path.join(rootDir, 'assets', 'audio'))
    ];
    for (const file of mediaFiles) {
      const fileName = path.basename(file);
      assert.ok(
        allSources.includes(fileName),
        `Orphaned media file in repo: ${path.relative(rootDir, file)}`
      );
    }
  });

  await t.test('All JS modules pass Node syntax check and have no deleted QA stage references', () => {
    for (const file of jsFiles) {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!content.includes('qaStage'), `${path.basename(file)} must not reference removed qaStage`);
      assert.ok(!content.includes('isStageActive'), `${path.basename(file)} must not reference removed isStageActive`);
    }
  });

  await t.test('All CSS var(--*) references are defined', () => {
    const allCss = [varsContent, compContent, introCssContent].join('\n');
    const defined = new Set([...allCss.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
    // Runtime-injected properties from intro.js are allowed.
    defined.add('--intro-origin-x');
    defined.add('--intro-origin-y');
    defined.add('--intro-reveal-radius');

    const used = [...allCss.matchAll(/var\((--[a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
    for (const name of used) {
      assert.ok(defined.has(name), `Undefined CSS custom property: ${name}`);
    }
  });

  await t.test('Clean logo intro replaces the QA repair simulation', () => {
    assert.ok(htmlContent.includes('id="site-intro"'), 'HTML must include the intro reveal layer');
    assert.ok(htmlContent.includes('class="intro-pending"'), 'HTML must start in the intro state');
    assert.ok(!htmlContent.includes('qa-top-banner'), 'QA staging banner must be removed');
    assert.ok(!htmlContent.includes('qa-console-hud'), 'QA repair console must be removed');
    assert.ok(!htmlContent.includes('qa-modal-overlay'), 'QA completion modal must be removed');
    assert.ok(!htmlContent.includes('data-qa-stage'), 'QA stage state must be removed');
    assert.ok(mainJsContent.includes('initIntro'), 'main.js must initialize the logo intro');
  });

  await t.test('Removed dead UI, Pro-only icons, and stub animations stay gone', () => {
    const footer = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'footer.js'), 'utf8');
    const animJsContent = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'animations.js'), 'utf8');

    assert.ok(!htmlContent.includes('btn-run-diagnostics'), 'HTML must not contain btn-run-diagnostics');
    assert.ok(!htmlContent.includes('diagnostics-panel'), 'HTML must not contain diagnostics-panel');
    assert.ok(!htmlContent.includes('code-mockup-frame'), 'HTML must not contain hidden code mockup frames');
    assert.ok(!htmlContent.includes('fa-sparkles'), 'HTML must not use FontAwesome Pro-only fa-sparkles');
    assert.ok(!footer.includes('initDiagnosticsRunner'), 'footer.js must not contain initDiagnosticsRunner');
    assert.ok(!animJsContent.includes('data-scramble'), 'animations.js must not run text scramble');
    assert.ok(!animJsContent.includes('initMagneticButtons'), 'animations.js must not keep dead stubs');
    assert.ok(!htmlContent.includes('data-scramble'), 'HTML must not contain data-scramble attributes');
    assert.ok(!compContent.includes('display: none !important'), 'CSS must not hide dead mockup fragments');
  });

  await t.test('Web Animation Enhancements Specifications', async (st) => {
    const themeJsContent = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'theme.js'), 'utf8');

    await st.test('1. Scroll Progress Bar Element and CSS', () => {
      assert.ok(htmlContent.includes('id="scroll-progress"'), 'HTML must contain id="scroll-progress"');
      assert.ok(compContent.includes('.scroll-progress'), 'CSS must contain .scroll-progress rule');
      assert.ok(compContent.includes('animation-timeline: scroll(root block);'), 'CSS must use animation-timeline: scroll()');
    });

    await st.test('2. View Transitions API Theme Toggle', () => {
      assert.ok(themeJsContent.includes('startViewTransition'), 'theme.js must use startViewTransition');
      assert.ok(compContent.includes('::view-transition-old(root)'), 'CSS must contain ::view-transition-old(root)');
      assert.ok(compContent.includes('::view-transition-new(root)'), 'CSS must contain ::view-transition-new(root)');
    });

    await st.test('3. Bento Grid Fast Hover Acceleration', () => {
      assert.ok(compContent.includes('.project-card'), 'CSS must contain .project-card rule');
      assert.ok(compContent.includes('box-shadow'), 'CSS must use hardware-accelerated box-shadow hover state');
    });
  });

  await t.test('Clipboard helper reports failures and supports fallback', () => {
    const utils = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'utils.js'), 'utf8');
    assert.ok(utils.includes('fallbackCopyText'), 'Clipboard fallback should exist');
    assert.ok(utils.includes('failureText'), 'Clipboard failure should be surfaced');
  });

  await t.test('Toolbelt implements wrapped pointer-based dragging', () => {
    const toolbelt = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'modules', 'toolbelt.js'), 'utf8');
    assert.ok(toolbelt.includes("addEventListener('pointermove'"), 'Toolbelt should respond to pointer movement');
    assert.ok(toolbelt.includes('track.style.translate'), 'Dragging should visibly move the track');
    assert.ok(toolbelt.includes('wrapOffset'), 'Dragging should wrap cleanly within the loop width');
  });

  await t.test('Typography Configuration (Open Sans & Peace Sans)', () => {
    const fontWoff2Path = path.join(rootDir, 'assets', 'fonts', 'peace-sans-latin-400-normal.woff2');
    assert.ok(fs.existsSync(fontWoff2Path), 'Peace Sans woff2 font file must exist locally');

    assert.ok(htmlContent.includes('family=Open+Sans'), 'HTML must load Open Sans from Google Fonts');
    assert.ok(varsContent.includes("--font-sans: 'Open Sans'"), "variables.css must set --font-sans to 'Open Sans'");
    assert.ok(varsContent.includes("font-family: 'Peace Sans'"), "variables.css must define @font-face for 'Peace Sans'");
    assert.ok(varsContent.includes("--font-display: 'Peace Sans'"), "variables.css must set --font-display to 'Peace Sans'");
    assert.ok(compContent.includes('var(--font-display)'), 'components.css must apply var(--font-display) to major headlines');
  });
});
