// Gera public/img/logo-launch-dev.png (512×512): o símbolo da Launch Dev na cor da marca sobre o preto.
// É a logo que os buscadores e assistentes de IA leem nos dados estruturados (JSON-LD do index.html).
// Refaça se a cor da marca (--marca em src/style.css) mudar.
//
// Uso: node scripts/logo-png.mjs   (precisa do Google Chrome instalado ou CHROME_PATH apontando para ele)
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const css = readFileSync(path.join(raiz, 'src', 'style.css'), 'utf8');
const marca = css.match(/--marca:\s*(#[0-9a-f]{6})/i)[1];
const html = readFileSync(path.join(raiz, 'index.html'), 'utf8');
const simbolo = html.match(/<symbol id="marca"[^>]*>([\s\S]*?)<\/symbol>/)[1];

const pagina = `<!doctype html><html><body style="margin:0;background:#09090b">
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" fill="#09090b"/>
  <svg x="136" y="96" width="240" height="320" viewBox="200 238 624 993" fill="${marca}">${simbolo}</svg>
</svg></body></html>`;

const navegador = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const aba = await navegador.newPage();
await aba.setViewport({ width: 512, height: 512, deviceScaleFactor: 1 });
await aba.setContent(pagina);
await aba.screenshot({ path: path.join(raiz, 'public', 'img', 'logo-launch-dev.png'), type: 'png', clip: { x: 0, y: 0, width: 512, height: 512 } });
await navegador.close();
console.log('feito: public/img/logo-launch-dev.png na cor', marca);
