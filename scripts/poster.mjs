// Gera as imagens de espera do banner em public/img/espaco/: o primeiro quadro do próprio 3D, sem o
// texto. Elas aparecem enquanto o 3D carrega e, como são o mesmo quadro, a troca não muda nada na tela.
// Refaça sempre que o banner do 3D mudar (câmera, Terra, estrelas, satélite, luz).
//
// Uso: com o npm run dev rodando, node scripts/poster.mjs [endereço]   (padrão http://localhost:5173/)
// Precisa do Google Chrome instalado (ou CHROME_PATH apontando para ele).
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const base = (process.argv[2] || 'http://localhost:5173/').replace(/\/?$/, '/');
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img', 'espaco');

// Computador: 21:9 (as telas mais estreitas cortam os lados, como a câmera). Celular: quadrado, no modo
// de toque (mesmas estrelas, mapas e lente do 3D do celular), mais leve: no celular ela não é pré-carregada
// e disputa a rede com as fontes.
const alvos = [
  { arquivo: 'poster.webp', largura: 3360, altura: 1440, escala: 1, toque: false, qualidade: 95 },
  { arquivo: 'poster-cel.webp', largura: 700, altura: 700, escala: 2, toque: true, qualidade: 84 }
];

const navegador = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb']
});
for (const a of alvos) {
  const pagina = await navegador.newPage();
  await pagina.setViewport({ width: a.largura, height: a.altura, deviceScaleFactor: a.escala, isMobile: a.toque, hasTouch: a.toque });
  await pagina.goto(base + '?poster', { waitUntil: 'load' });
  await pagina.waitForFunction(() => document.documentElement.classList.contains('tem-3d'), { timeout: 120000 });
  await new Promise((fim) => setTimeout(fim, 2500));
  await pagina.screenshot({ path: path.join(pasta, a.arquivo), type: 'webp', quality: a.qualidade });
  console.log('feito:', a.arquivo);
  await pagina.close();
}
await navegador.close();
