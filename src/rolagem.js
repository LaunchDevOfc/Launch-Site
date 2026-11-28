/* =====================================================================
   ROLAGEM: as medidas das seções e o progresso de cada capítulo
   Uma fonte só para o texto (main.js) e para o 3D (src/3d/mundo.js): os dois leem os mesmos
   números, então a etapa que aparece escrita é a mesma em que a sonda está.
   As medidas ficam guardadas e só são refeitas quando a página muda de tamanho (nada de medir
   o layout a cada quadro).
   ===================================================================== */

const limitar = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const m = {
  vh: 1,
  max: 1,
  secoes: {},      // id do capítulo → { topo, altura }
  fixos: {}        // seções que param na tela → { inicio, fim }
};
const ouvintes = new Set();

// Topo absoluto de um elemento pela cadeia de offsetParent (não depende da rolagem nem do sticky).
function topoAbs(el) {
  let y = 0;
  for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
  return y;
}

export function medir() {
  m.vh = window.innerHeight || 1;
  m.max = Math.max(1, document.documentElement.scrollHeight - m.vh);
  document.querySelectorAll('[data-capitulo]').forEach((secao) => {
    m.secoes[secao.getAttribute('data-capitulo')] = { topo: topoAbs(secao), altura: secao.offsetHeight };
  });
  // Seções que param: o palco gruda quando o topo natural dele chega no alto da tela e solta
  // quando o fim da seção chega no fim da tela.
  [['etapas', '.etapas-palco'], ['sobre', '.lancamento-palco'], ['resultados', '.resultados-palco']].forEach(([id, seletor]) => {
    const s = m.secoes[id];
    const secao = document.querySelector('[data-capitulo="' + id + '"]');
    const palco = secao && secao.querySelector(seletor);
    if (!s || !palco) return;
    const antes = palco.previousElementSibling;
    const deslocamento = antes ? antes.offsetTop + antes.offsetHeight : 0;
    const inicio = s.topo + deslocamento;
    m.fixos[id] = { inicio, fim: Math.max(inicio + 1, s.topo + s.altura - m.vh) };
  });
  ouvintes.forEach((fn) => fn(m));
  return m;
}

export function aoMedir(fn) { ouvintes.add(fn); }
export const medidas = () => m;

/* Progresso dentro de uma seção que para na tela: 0 quando o palco gruda, 1 quando solta. */
export function progressoFixo(id, y) {
  const f = m.fixos[id];
  if (!f) return 0;
  return limitar((y - f.inicio) / (f.fim - f.inicio));
}

/* Etapas: posição da sonda na rota, de 0 (farol 1) a 5 (farol 6). Chega no último farol a 91%
   da seção e fica ali até o fim, para a entrega ter tempo de leitura. */
export function sondaNaRota(y) {
  return limitar(progressoFixo('etapas', y) * 1.1) * 5;
}
export function etapaAtiva(y) {
  return Math.min(5, Math.floor(sondaNaRota(y) + 0.02));
}

/* Resultados: a seção para na tela. No primeiro trecho a câmera termina a viagem até a Lua
   (CHEGADA_LUA); depois a lista vira de cima para baixo até 92% e o fim fica parado para leitura.
   Devolve quanto da lista já virou (0 a 1). */
export const CHEGADA_LUA = 0.2;
export function viradas(y) {
  return limitar((progressoFixo('resultados', y) - CHEGADA_LUA) / (0.92 - CHEGADA_LUA));
}

/* Quem somos: progresso da decolagem (0 a 1). */
export function decolagem(y) {
  return progressoFixo('sobre', y);
}

let agendado = null;
export function iniciarMedidas() {
  medir();
  const remedir = () => {
    clearTimeout(agendado);
    agendado = setTimeout(medir, 80);
  };
  window.addEventListener('resize', remedir);
  window.addEventListener('load', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  if ('ResizeObserver' in window) new ResizeObserver(remedir).observe(document.body);
}
