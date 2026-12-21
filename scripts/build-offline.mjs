/**
 * Zero-dependency bundler that compiles the modular web app into a single
 * self-contained offline HTML file (`dist/accessible-reading-framework-offline.html`)
 * that works directly via file:// with no server and no internet connection.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const moduleOrder = [
  'src/data/framework.js',
  'src/state/store.js',
  'src/export/zip.js',
  'src/export/docx.js',
  'src/export/htmlReport.js',
  'src/export/markdown.js',
  'src/ui/render.js',
  'src/app.js',
];

function stripModuleSyntax(code) {
  // Remove multi-line or single-line import statements
  let cleaned = code.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '');
  // Replace `export function`, `export const`, `export let`, `export class` with plain declarations
  cleaned = cleaned.replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '');
  return cleaned;
}

export function buildOfflineBundle() {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(rootDir, 'src/styles/main.css'), 'utf8');
  const iconSvg = fs.readFileSync(path.join(rootDir, 'icons/icon.svg'), 'utf8');
  const iconDataUri = `data:image/svg+xml,${encodeURIComponent(iconSvg)}`;

  const bundledJsParts = moduleOrder.map((relPath) => {
    const absPath = path.join(rootDir, relPath);
    const src = fs.readFileSync(absPath, 'utf8');
    return `/* === ${relPath} === */\n${stripModuleSyntax(src)}`;
  });

  const bundledJs = `(function () {\n'use strict';\n${bundledJsParts.join('\n\n')}\n})();`;

  let outHtml = indexHtml;
  // Remove external manifest link (not applicable for standalone file:// bundle)
  outHtml = outHtml.replace(/\s*<link rel="manifest"[^>]*>\s*/i, '\n  ');
  // Inline SVG icon
  outHtml = outHtml.replace(
    /<link rel="icon"[^>]*>/i,
    `<link rel="icon" type="image/svg+xml" href="${iconDataUri}">`
  );
  // Inline CSS
  outHtml = outHtml.replace(
    /<link rel="stylesheet" href="\.\/src\/styles\/main\.css">/i,
    `<style>\n${css}\n  </style>`
  );
  // Inline JS bundle (escape closing script tags safely if any exist)
  const safeJs = bundledJs.replace(/<\/script>/gi, '<\\/script>');
  outHtml = outHtml.replace(
    /<script type="module" src="\.\/src\/app\.js"><\/script>/i,
    `<script>\n${safeJs}\n  </script>`
  );

  const distDir = path.join(rootDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'accessible-reading-framework-offline.html');
  fs.writeFileSync(outPath, outHtml, 'utf8');

  return { outPath, sizeBytes: Buffer.byteLength(outHtml, 'utf8') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outPath, sizeBytes } = buildOfflineBundle();
  console.log(`Built standalone offline HTML: ${outPath} (${(sizeBytes / 1024).toFixed(1)} KB)`);
}
