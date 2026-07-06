/**
 * Deterministic frame capture for the lightweight canvas animations.
 *
 * Loads a frame-driven HTML (one that exposes window.TOTAL_FRAMES and
 * window.renderFrame(n)), then screenshots every frame at 1080×1080 via headless
 * Chrome (Playwright, using the system Chrome channel — no browser download).
 *
 *   node lightweight/capture.js <html> <frameDir>
 *   node lightweight/capture.js breakout-volume.html out/breakout/frames
 *
 * Output: <frameDir>/frame-0000.png … ready for ffmpeg (see mp4.sh).
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

async function main() {
  const here = __dirname;
  const htmlArg = process.argv[2] || 'breakout-volume.html';
  const html = path.isAbsolute(htmlArg) ? htmlArg : path.join(here, htmlArg);
  const frameDir = path.resolve(process.argv[3] || 'out/capture/frames');
  fs.mkdirSync(frameDir, { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome', args: ['--force-device-scale-factor=1'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + html + '?capture=1');   // disables the page's own preview loop
  await page.waitForFunction(() => window.__chartReady && typeof window.renderFrame === 'function');
  // let the webfont settle so text metrics are final
  await page.waitForTimeout(400);

  const total = await page.evaluate(() => window.TOTAL_FRAMES);
  console.log(`Capturing ${total} frames -> ${frameDir}`);
  for (let n = 0; n < total; n++) {
    await page.evaluate((i) => window.renderFrame(i), n);
    // let async renderers (TradingView Lightweight Charts) paint before capture;
    // harmless for sync canvas renderers
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const file = path.join(frameDir, `frame-${String(n).padStart(4, '0')}.png`);
    await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1080, height: 1080 } });
    if (n % 20 === 0) process.stdout.write(`  ${n}/${total}\r`);
  }
  await browser.close();
  console.log(`\nDone: ${total} frames in ${frameDir}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
