/**
 * Load the bundled Sora faces so renders don't depend on a network font fetch
 * (a Google-Fonts request mid-render is a non-determinism + flakiness source).
 */

import { staticFile } from 'remotion';

let loaded = false;

export function loadSora(): void {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const faces: { file: string; weight: number }[] = [
    { file: 'Sora-Regular.otf', weight: 400 },
    { file: 'Sora-SemiBold.otf', weight: 600 },
    { file: 'Sora-Bold.otf', weight: 700 },
    { file: 'Sora-ExtraBold.otf', weight: 800 },
  ];
  const style = document.createElement('style');
  style.textContent = faces
    .map(
      (f) => `@font-face{font-family:'Sora';font-weight:${f.weight};font-style:normal;src:url('${staticFile('fonts/' + f.file)}') format('opentype');}`,
    )
    .join('\n');
  document.head.appendChild(style);
}
