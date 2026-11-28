// Gera as imagens do fundo do céu (Via Láctea + nebulosas) em public/img/espaco/:
// nebulosa.webp (computador, 2048x1024) e nebulosa-cel.webp (celular, 1024x512).
//
// Por que imagem pronta: o desenho das nebulosas (NEBULOSA_PINTAR, em src/3d/pecas.js) é pesado demais
// para compilar no navegador. Numa GTX 1050 Ti com Direct3D11 levou 30 s, com a página congelada.
// Então ele roda só aqui, uma vez, e o site baixa o resultado.
// Refaça sempre que mudar NEBULOSA_PINTAR (cores, posição ou tamanho das nebulosas, Via Láctea).
//
// Uso: com o npm run dev rodando, node scripts/nebulosa.mjs [endereço]   (padrão http://localhost:5173/)
// Demora cerca de 1 minuto (a compilação lenta acontece aqui, não no site).
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const base = (process.argv[2] || 'http://localhost:5173/').replace(/\/?$/, '/');
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img', 'espaco');

const alvos = [
  { arquivo: 'nebulosa.webp', celular: false },
  { arquivo: 'nebulosa-cel.webp', celular: true }
];

const navegador = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  protocolTimeout: 300000,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});
const pagina = await navegador.newPage();
// A página de privacidade não tem 3D: só serve para o Vite entregar os módulos.
await pagina.goto(base + 'privacidade/', { waitUntil: 'load' });
for (const a of alvos) {
  const dados = await pagina.evaluate(async (celular) => {
    const { THREE, pintarNebulosa } = await import('/src/3d/pecas.js');
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    const alvo = pintarNebulosa(renderer, celular);
    const { width: l, height: a } = alvo;
    const px = new Uint8Array(l * a * 4);
    renderer.readRenderTargetPixels(alvo, 0, 0, l, a, px);
    // O WebGL lê de baixo para cima; a imagem vai de cima para baixo (o TextureLoader desvira).
    const tela = document.createElement('canvas');
    tela.width = l;
    tela.height = a;
    const ctx = tela.getContext('2d');
    const img = ctx.createImageData(l, a);
    for (let y = 0; y < a; y++) img.data.set(px.subarray((a - 1 - y) * l * 4, (a - y) * l * 4), y * l * 4);
    ctx.putImageData(img, 0, 0);
    alvo.dispose();
    renderer.dispose();
    // Sem perda: os degradês são escuros e qualquer bloco da compressão apareceria no céu.
    return tela.toDataURL('image/webp', 1).split(',')[1];
  }, a.celular);
  writeFileSync(path.join(pasta, a.arquivo), Buffer.from(dados, 'base64'));
  console.log('feito:', a.arquivo);
}
await navegador.close();
