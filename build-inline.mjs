/**
 * Genera un HTML autocontenido (inline) para abrir desde Google Drive / PC sin servidor
 * Uso: node build-inline.mjs
 * Salida: dist/LosasPilotes_NSR10.html
 */
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const distDir = './dist';
const assetsDir = join(distDir, 'assets');

// Leer los archivos del build
const assetFiles = readdirSync(assetsDir);
const jsFile  = assetFiles.find(f => f.endsWith('.js'));
const cssFile = assetFiles.find(f => f.endsWith('.css'));

const jsContent  = readFileSync(join(assetsDir, jsFile),  'utf-8');
const cssContent = readFileSync(join(assetsDir, cssFile), 'utf-8');

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="description" content="Cálculo de losas sobre pilotes en suelos estratificados – NSR-10 / Braja Das" />
  <meta name="theme-color" content="#1e3a5f" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="LosaPilotes" />
  <title>Calculadora Losas sobre Pilotes – NSR-10 / Braja Das</title>
  <!-- Estilos inlineados -->
  <style>
${cssContent}
  </style>
</head>
<body>
  <div id="root"></div>
  <!-- App inlineada -->
  <script type="module">
${jsContent}
  </script>
</body>
</html>`;

const outPath = join(distDir, 'LosasPilotes_NSR10.html');
writeFileSync(outPath, html, 'utf-8');

const sizeKB = Math.round(html.length / 1024);
console.log(`✓ Archivo generado: ${outPath}`);
console.log(`  Tamaño: ${sizeKB} KB (${Math.round(sizeKB/1024*10)/10} MB)`);
console.log(`  Listo para abrir desde Drive, celular o PC sin servidor`);
