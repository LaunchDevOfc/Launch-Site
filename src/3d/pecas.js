/* =====================================================================
   AS PEÇAS DO ESPAÇO (Three.js r186), versão realista (22/11/2026)
   - Terra e Lua com os mapas reais da NASA (domínio público; créditos no README): de dia o Blue Marble
     com as nuvens, de noite as luzes das cidades do Black Marble 2016; a Lua com o mosaico de cor e o
     relevo do LRO. Os arquivos ficam em public/img/espaco/ e só baixam junto com o 3D.
   - O resto é gerado aqui: céu (Via Láctea + estrelas), sol, asteroides, satélite, a sonda (a carga),
     as balizas e a trajetória das Etapas, a plataforma de lançamento e o foguete (o símbolo da Launch Dev
     extrudado do próprio SVG da página, com um motor de verdade na abertura de baixo).
   - A cor da marca (lida do CSS pelo mundo.js) pinta só o que é da Launch Dev: o foguete, a trajetória,
     as luzes de sinalização. Planeta, Lua, céu, fumaça e fogo têm as cores reais.
   ===================================================================== */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };

/* Devolve a vez ao navegador entre etapas pesadas: a montagem não vira tarefa longa. */
export const ceder = () => new Promise((fim) => {
  if (window.scheduler && typeof window.scheduler.yield === 'function') window.scheduler.yield().then(fim);
  else setTimeout(fim, 0);
});

/* Sorteio com semente: o espaço sai sempre igual. */
export function sorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f4 = (x) => Number(x).toFixed(4);

/* ---------- Ruído (GLSL) ---------- */
const RUIDO = /* glsl */`
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
                 mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
                 mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int oitavas) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= oitavas) break;
    s += a * vnoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}
// Relevo a partir de uma altura (sem textura): inclina a normal pelas derivadas da tela.
vec3 relevo(vec3 pos, vec3 n, float h, float forca) {
  vec3 sx = dFdx(pos);
  vec3 sy = dFdy(pos);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dFdx(h) * forca * r1 + dFdy(h) * forca * r2);
  return normalize(abs(det) * n - grad);
}
`;

/* Relevo fino e aspereza variável em materiais padrão (pintura, folha dourada, rocha): o ruído segue a
   própria peça (posição local), então não "escorre" quando ela se move. */
export function comRelevo(material, { freq = 20, forca = 0.01, oitavas = 3, aspereza = 0, chave = '' } = {}) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosObj = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosObj;\n' + RUIDO)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = relevo(-vViewPosition, normal, fbm(vPosObj * ${f4(freq)}, ${oitavas}), ${f4(forca)});`);
    if (aspereza) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (1.0 - ${f4(aspereza)} + 2.0 * ${f4(aspereza)} * vnoise(vPosObj * ${f4(freq * 0.37)})), 0.04, 1.0);`);
    }
  };
  material.customProgramCacheKey = () => 'relevo-' + chave + freq + forca + oitavas + aspereza;
  return material;
}

/* ---------- Ruído (JS), para deformar os asteroides ---------- */
function hashJS(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function ruidoJS(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hashJS(ix + dx, iy + dy, iz + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
           l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/* ---------- Texturas desenhadas num canvas ---------- */
export function texturaBrilho(miolo = 0.35) {
  const t = 128;
  const tela = document.createElement('canvas');
  tela.width = tela.height = t;
  const ctx = tela.getContext('2d');
  const g = ctx.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(miolo, 'rgba(255,255,255,0.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, t, t);
  const tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Brilho de lente do sol: miolo, halo e quatro raios finos (como numa foto). */
export function texturaEstrela() {
  const t = 256;
  const tela = document.createElement('canvas');
  tela.width = tela.height = t;
  const ctx = tela.getContext('2d');
  const c = t / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.06, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, t, t);
  ctx.globalCompositeOperation = 'lighter';
  [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].forEach((a, i) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(a);
    const comp = i < 2 ? c : c * 0.55;
    const raio = ctx.createLinearGradient(-comp, 0, comp, 0);
    raio.addColorStop(0, 'rgba(255,255,255,0)');
    raio.addColorStop(0.5, i < 2 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.22)');
    raio.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = raio;
    ctx.fillRect(-comp, -1, comp * 2, 2);
    ctx.restore();
  });
  const tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Reflexo de estúdio (para metal e pintura), bem baixo: no espaço quase tudo é escuro. */
export function criarReflexo(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const textura = pmrem.fromScene(sala, 0.04).texture;
  sala.dispose();
  pmrem.dispose();
  return textura;
}

/* =====================================================================
   CÉU: Via Láctea e nuvens de estrelas (pintadas uma vez numa textura) + estrelas que cintilam
   Desde 26/11/2026 o brilho do céu é só azul, como numa foto da Via Láctea: o azul que fica em volta
   das estrelas, de marinho a ciano quase branco no miolo, cortado por veios de poeira escura. Nada de
   rosa/magenta. Fora da faixa e das nuvens o céu é quase preto e quem aparece são as estrelas.
   Cada trecho da viagem tem uma nuvem ao fundo. A textura guarda a cor em sRGB (mais degraus no
   escuro, sem faixas) e o céu multiplica pela intensidade.
   ===================================================================== */
const NEBULOSA_PINTAR = /* glsl */`
varying vec2 vUv;
${RUIDO}
// Escala do azul (luz linear): preto, marinho, azul, ciano e quase branco no miolo mais aceso.
vec3 azul(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c1 = vec3(0.001, 0.006, 0.08);
  vec3 c2 = vec3(0.008, 0.07, 0.46);
  vec3 c3 = vec3(0.07, 0.33, 0.95);
  vec3 c4 = vec3(0.55, 0.82, 1.0);
  if (t < 0.28) return c1 * (t / 0.28) * (t / 0.28);
  if (t < 0.58) return mix(c1, c2, (t - 0.28) / 0.3);
  if (t < 0.84) return mix(c2, c3, (t - 0.58) / 0.26);
  return mix(c3, c4, (t - 0.84) / 0.16);
}
// Uma nuvem de estrelas: luz de 0 a 1, irregular, mais forte no centro, com veios de poeira escura.
float nuvem(vec3 d, vec3 c, float raio, float semente) {
  float ang = acos(clamp(dot(d, normalize(c)), -1.0, 1.0));
  if (ang > raio * 2.3) return 0.0;
  float r = ang / raio;
  float queda = exp(-r * r * 1.6);
  vec3 q = d * (2.4 / raio) + vec3(semente, semente * 1.7, -semente * 0.6);
  vec3 w = vec3(fbm(q, 4), fbm(q + vec3(5.2, 1.3, 2.8), 4), fbm(q + vec3(1.7, 9.2, 4.4), 4));
  float n = fbm(q * 1.3 + w * 1.7, 5);
  float luz = smoothstep(0.28, 0.8, n) * queda * (0.55 + 0.6 * n) + pow(queda, 5.0) * 0.22;
  float poeira = smoothstep(0.5, 0.74, fbm(q * 1.9 - w * 1.2 + 3.0, 5));
  return luz * (1.0 - poeira * 0.88);
}
vec3 paraSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  float lon = (vUv.x - 0.5) * 6.2831853;
  float lat = (vUv.y - 0.5) * 3.1415926;
  vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
  // Via Láctea: um grande círculo inclinado, mais largo e claro perto do centro galáctico.
  vec3 eixo = normalize(vec3(0.35, 1.0, -0.25));
  vec3 centro = normalize(vec3(0.6, -0.05, 0.75));
  float perto = pow(max(dot(d, centro), 0.0), 2.0);
  float largura = 0.15 + 0.14 * perto;
  float faixa = exp(-pow(dot(d, eixo) / largura, 2.0));
  float n1 = fbm(d * 3.0 + 4.0, 6);
  float poeiraVL = smoothstep(0.45, 0.7, fbm(d * 6.0 + 1.3, 6));
  float luz = faixa * (0.25 + 0.75 * n1) * (0.55 + 0.75 * perto) * (1.0 - poeiraVL * 0.85);
  // As nuvens (direção, tamanho, semente) × força.
  luz += nuvem(d, vec3(0.12, 0.42, -0.9), 0.28, 1.3) * 0.95;   // banner
  luz += nuvem(d, vec3(-0.3, 0.75, 0.6), 0.35, 9.3) * 0.75;    // Serviços
  luz += nuvem(d, vec3(0.55, 0.08, 0.83), 0.4, 4.1) * 0.85;    // Etapas
  luz += nuvem(d, vec3(-0.6, 0.32, 0.73), 0.3, 7.7) * 0.8;     // Quem somos
  luz += nuvem(d, vec3(-0.68, -0.42, 0.6), 0.42, 2.6) * 0.85;  // Resultados
  luz += nuvem(d, vec3(-0.5, 0.3, -0.81), 0.36, 5.5) * 0.8;    // Dúvidas e Contato
  luz += nuvem(d, vec3(0.85, -0.25, -0.45), 0.35, 3.4) * 0.7;
  luz = 1.0 - exp(-1.5 * luz);
  gl_FragColor = vec4(paraSrgb(azul(luz)), 1.0);
}`;

/* Só o scripts/nebulosa.mjs usa isto (gera public/img/espaco/nebulosa*.webp). Não chamar no site: com
   Direct3D11 o shader acima leva ~30 s para compilar e congela o navegador. */
export function pintarNebulosa(renderer, celular = false) {
  const largura = celular ? 1024 : 2048;
  const alvo = new THREE.WebGLRenderTarget(largura, largura / 2, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  alvo.texture.wrapS = THREE.RepeatWrapping;
  const cena = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: NEBULOSA_PINTAR,
    depthTest: false,
    depthWrite: false
  }));
  cena.add(quadro);
  const antes = renderer.getRenderTarget();
  renderer.setRenderTarget(alvo);
  renderer.render(cena, cam);
  renderer.setRenderTarget(antes);
  quadro.geometry.dispose();
  quadro.material.dispose();
  return alvo;
}

/* Cor de estrela pela temperatura (tom de 0 a 1): azuladas, brancas, amareladas e alaranjadas. */
const COR_ESTRELA = /* glsl */`
vec3 corEstrela(float t) {
  return t < 0.18 ? vec3(0.7, 0.8, 1.0) : (t > 0.9 ? vec3(1.0, 0.72, 0.5) : (t > 0.72 ? vec3(1.0, 0.9, 0.75) : vec3(1.0)));
}`;

export function criarCeu({ nebulosa, celular }) {
  const grupo = new THREE.Group();

  // Fundo: esfera enorme por dentro com a Via Láctea e as nebulosas. Um pontilhado fino (abaixo de um
  // degrau de cor) evita faixas nos degradês escuros.
  // Cor (27/11/2026): a imagem é pintada em azul, mas aparece na cor da marca (uTinta, ver pintar() abaixo).
  // O canal azul da imagem diz quanta luz tem; o vermelho, quanto do miolo já é quase branco. A luz fraca
  // é escurecida (potência) para o brilho ficar discreto, só nos miolos das nuvens.
  const fundo = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uMapa: { value: nebulosa }, uTinta: { value: new THREE.Color(0.07, 0.33, 0.95) } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMapa;
      uniform vec3 uTinta;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415926 + 0.5);
        vec3 t = texture2D(uMapa, uv).rgb;
        float luz = pow(t.b, 1.5);
        float branco = t.r * luz;
        vec3 tingido = uTinta * max(luz - branco, 0.0) + mix(vec3(1.0), uTinta, 0.4) * branco;
        vec3 cor = vec3(0.0005, 0.0006, 0.0010) + tingido * 0.18;
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
        float pont = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor.rgb += pont / 255.0;
      }`
  }));
  fundo.renderOrder = -10;
  fundo.frustumCulled = false;
  grupo.add(fundo);

  // Estrelas: pontos numa casca esférica; mais densas na faixa da galáxia.
  const r = sorteio(7);
  const eixo = new THREE.Vector3(0.35, 1, -0.25).normalize();
  const v = new THREE.Vector3();
  function sortearCampo(total, tamanho, densaNaFaixa) {
    const pos = new Float32Array(total * 3);
    const tam = new Float32Array(total);
    const fase = new Float32Array(total);
    const tom = new Float32Array(total);
    let i = 0;
    while (i < total) {
      v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
      if (v.lengthSq() > 1 || v.lengthSq() < 0.01) continue;
      v.normalize();
      const naFaixa = Math.exp(-Math.pow(v.dot(eixo) / 0.25, 2));
      if (r() > (1 - densaNaFaixa) + naFaixa * densaNaFaixa) continue;
      v.multiplyScalar(600);
      pos.set([v.x, v.y, v.z], i * 3);
      tam[i] = tamanho(r());
      fase[i] = r() * 6.283;
      tom[i] = r();
      i++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
    geo.setAttribute('aTom', new THREE.BufferAttribute(tom, 1));
    return geo;
  }
  const vertice = /* glsl */`
    attribute float aTam; attribute float aFase; attribute float aTom;
    uniform float uTempo; uniform float uPx; uniform float uCintila;
    varying float vBrilho; varying float vTom;
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      float c = 1.0 - uCintila + uCintila * sin(uTempo * (0.5 + aTom * 1.5) + aFase);
      vBrilho = c * (0.75 + 0.9 * smoothstep(1.0, 3.4, aTam));
      vTom = aTom;
      gl_PointSize = aTam * uPx;
    }`;

  // Campo principal: milhares de estrelas pequenas.
  const estrelas = new THREE.Points(sortearCampo(celular ? 5600 : 11000, (k) => 1.25 + Math.pow(k, 5) * 4.0, 0.72), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTempo: { value: 0 }, uPx: { value: 1 }, uCintila: { value: 0.2 } },
    vertexShader: vertice,
    fragmentShader: /* glsl */`
      varying float vBrilho; varying float vTom;
      ${COR_ESTRELA}
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(corEstrela(vTom) * a * a * 1.7 * vBrilho, 1.0);
      }`
  }));
  estrelas.frustumCulled = false;
  estrelas.renderOrder = -9;
  grupo.add(estrelas);

  // Poeira de estrelas: milhares de estrelas fracas, sorteadas onde a imagem do céu tem brilho azul (a
  // faixa da Via Láctea e as nuvens) e quase nenhuma nos veios escuros. É o que faz o azul parecer
  // feito de estrelas, como na foto de referência. Sorteio por tabela acumulada: rápido, sem tentativas.
  function sortearPoeira(total) {
    const L = 512, A = 256;
    const tela = document.createElement('canvas');
    tela.width = L;
    tela.height = A;
    const ctx = tela.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(nebulosa.image, 0, 0, L, A);
    const px = ctx.getImageData(0, 0, L, A).data;
    const acumulado = new Float64Array(L * A);
    let soma = 0;
    for (let y = 0; y < A; y++) {
      const area = Math.cos(((0.5 - (y + 0.5) / A)) * Math.PI);
      for (let x = 0; x < L; x++) {
        const b = px[(y * L + x) * 4 + 2] / 255;
        soma += b * b * b * area;
        acumulado[y * L + x] = soma;
      }
    }
    const pos = new Float32Array(total * 3);
    const tam = new Float32Array(total);
    const fase = new Float32Array(total);
    const tom = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const alvo = r() * soma;
      let lo = 0, hi = acumulado.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (acumulado[m] < alvo) lo = m + 1; else hi = m;
      }
      const lon = ((lo % L + r()) / L - 0.5) * Math.PI * 2;
      const lat = (0.5 - (Math.floor(lo / L) + r()) / A) * Math.PI;
      v.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(600);
      pos.set([v.x, v.y, v.z], i * 3);
      tam[i] = 1.0 + Math.pow(r(), 3) * 1.3;
      fase[i] = r() * 6.283;
      tom[i] = r();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aTam', new THREE.BufferAttribute(tam, 1));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
    geo.setAttribute('aTom', new THREE.BufferAttribute(tom, 1));
    return geo;
  }
  const poeira = new THREE.Points(sortearPoeira(celular ? 12000 : 30000), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTempo: { value: 0 }, uPx: { value: 1 }, uCintila: { value: 0.15 }, uPoeira: { value: new THREE.Color(0.78, 0.88, 1.0) } },
    vertexShader: vertice,
    fragmentShader: /* glsl */`
      varying float vBrilho; varying float vTom;
      uniform vec3 uPoeira;
      ${COR_ESTRELA}
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(corEstrela(vTom), uPoeira, 0.5) * a * a * 1.5 * vBrilho, 1.0);
      }`
  }));
  poeira.frustumCulled = false;
  poeira.renderOrder = -9;
  grupo.add(poeira);

  // Poucas estrelas grandes, com brilho em volta e os quatro raios finos das fotos de telescópio.
  const grandes = new THREE.Points(sortearCampo(celular ? 36 : 70, (k) => 11 + k * 12, 0.4), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTempo: { value: 0 }, uPx: { value: 1 }, uCintila: { value: 0.12 } },
    vertexShader: vertice,
    fragmentShader: /* glsl */`
      varying float vBrilho; varying float vTom;
      ${COR_ESTRELA}
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d2 = dot(c, c);
        float miolo = exp(-d2 * 320.0);
        float halo = exp(-d2 * 34.0) * 0.2;
        float raios = (exp(-abs(c.x) * 80.0) * exp(-abs(c.y) * 7.0) + exp(-abs(c.y) * 80.0) * exp(-abs(c.x) * 7.0)) * 0.32;
        float a = (miolo + halo + raios) * smoothstep(0.5, 0.32, length(c)) * vBrilho * 0.85;
        gl_FragColor = vec4(mix(vec3(1.0), corEstrela(vTom), 0.7) * a, 1.0);
      }`
  }));
  grandes.frustumCulled = false;
  grandes.renderOrder = -9;
  grupo.add(grandes);

  // Cor da marca → cor das nuvens. Normalizada (o canal mais forte vira 1) e com a luminância limitada:
  // cores claras (amarelo, verde) acenderiam o céu muito mais que as escuras. As quentes e saturadas
  // (vermelho, laranja, magenta) chamam o olho mesmo com pouca luminância, então têm um teto próprio.
  // Simulado nas 6 cores da barra: todas ficam no mesmo nível, mais escuras que o azul de antes.
  const LUMINANCIA_MAX = 0.2;
  const TETO = 0.6;
  const tinta = fundo.material.uniforms.uTinta.value;
  const corPoeira = poeira.material.uniforms.uPoeira.value;
  function pintar(cor) {
    const maior = Math.max(cor.r, cor.g, cor.b) || 1;
    tinta.setRGB(cor.r / maior, cor.g / maior, cor.b / maior);
    const lum = 0.2126 * tinta.r + 0.7152 * tinta.g + 0.0722 * tinta.b;
    tinta.multiplyScalar(Math.min(TETO, LUMINANCIA_MAX / Math.max(lum, 0.01)));
    // Poeira de estrelas: quase branca, com um toque da cor (antes, um toque de azul).
    corPoeira.setRGB(1, 1, 1).lerp(new THREE.Color(cor.r / maior, cor.g / maior, cor.b / maior), 0.25);
  }

  return {
    grupo,
    pintar,
    atualizar(t, px) {
      for (const m of [estrelas.material, poeira.material, grandes.material]) {
        m.uniforms.uTempo.value = t;
        m.uniforms.uPx.value = px;
      }
    }
  };
}

/* =====================================================================
   TERRA: mapa do dia (com nuvens), luzes das cidades no lado escuro, brilho do sol no oceano e
   atmosfera azul que fica laranja na linha do pôr do sol.
   ===================================================================== */
export function criarPlaneta({ raio, sol, dia, noite, noiteDetalhe, regiaoDetalhe, celular }) {
  const grupo = new THREE.Group();
  // Luzes em alta resolução só na região que aparece de perto (o Brasil do banner): o mapa do mundo
  // inteiro nessa resolução pesaria dez vezes mais na placa de vídeo.
  const r = regiaoDetalhe || { lon: [-90, -20], lat: [-50, 10] };
  const uniforms = {
    uDia: { value: dia },
    uNoite: { value: noite },
    uNoiteBR: { value: noiteDetalhe || noite },
    uRegiao: { value: new THREE.Vector4((r.lon[0] + 180) / 360, (r.lat[0] + 90) / 180, (r.lon[1] + 180) / 360, (r.lat[1] + 90) / 180) },
    uTemDetalhe: { value: noiteDetalhe ? 1 : 0 },
    uSol: { value: sol },
    uTempo: { value: 0 }
  };
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(raio, celular ? 144 : 200, celular ? 96 : 128), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vP;
      void main() {
        vUv = uv;
        vP = normalize(position);
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uDia; uniform sampler2D uNoite; uniform sampler2D uNoiteBR; uniform vec4 uRegiao; uniform float uTemDetalhe;
      uniform vec3 uSol; uniform float uTempo;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vP;
      ${RUIDO}
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        vec3 dia = texture2D(uDia, vUv).rgb;
        float lum = dot(dia, vec3(0.3, 0.55, 0.15));
        float sat = max(dia.r, max(dia.g, dia.b)) - min(dia.r, min(dia.g, dia.b));
        float nuvem = smoothstep(0.14, 0.5, lum) * (1.0 - smoothstep(0.06, 0.28, sat));
        float oceano = smoothstep(0.004, 0.03, dia.b - dia.r * 1.6) * (1.0 - nuvem);

        float l = dot(N, uSol);
        float dif = clamp(l + 0.03, 0.0, 1.0) * smoothstep(-0.07, 0.1, l);
        // A luz do sol avermelha perto do terminador (o sol baixo atravessa mais atmosfera).
        vec3 corSol = mix(vec3(1.0, 0.46, 0.2), vec3(1.0, 0.97, 0.93), smoothstep(0.0, 0.3, l));
        vec3 cor = dia * dif * corSol * 2.1;
        // Brilho do sol no oceano.
        vec3 H = normalize(uSol + V);
        float nh = max(dot(N, H), 0.0);
        cor += corSol * oceano * smoothstep(0.0, 0.12, l) * (pow(nh, 90.0) * 1.6 + pow(nh, 12.0) * 0.07);

        // Luzes das cidades no lado escuro (laranja de lâmpada de sódio, mais branco no centro).
        float noite = smoothstep(0.1, -0.16, l);
        float luz = texture2D(uNoite, vUv).r;
        // Detalhe do Brasil: troca suave na borda do recorte.
        vec2 ruv = (vUv - uRegiao.xy) / (uRegiao.zw - uRegiao.xy);
        float noRecorte = uTemDetalhe * smoothstep(0.0, 0.05, ruv.x) * smoothstep(0.0, 0.05, 1.0 - ruv.x) * smoothstep(0.0, 0.05, ruv.y) * smoothstep(0.0, 0.05, 1.0 - ruv.y);
        luz = mix(luz, texture2D(uNoiteBR, clamp(ruv, 0.0, 1.0)).r, noRecorte);
        float grao = vnoise(vP * 3600.0);
        float perto = 1.0 - smoothstep(0.4, 1.2, length(fwidth(vP * 3600.0)));
        luz *= mix(1.0, 0.6 + 0.8 * grao, perto * (1.0 - noRecorte * 0.6));
        luz = pow(luz, 1.2) * 2.8 * (1.0 - nuvem * 0.75);
        vec3 corLuz = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.86, 0.62), smoothstep(0.35, 1.2, luz));
        cor += corLuz * luz * noite;
        cor += dia * 0.006 * vec3(0.55, 0.65, 1.0) * noite;   // luar fraquinho

        // Névoa da atmosfera perto da borda do disco.
        float ndv = max(dot(N, V), 0.0);
        float borda = pow(1.0 - ndv, 3.0);
        float lado = smoothstep(-0.25, 0.45, l);
        float poente = exp(-pow((l - 0.02) / 0.16, 2.0));
        vec3 ar = vec3(0.22, 0.5, 1.0) * lado + vec3(1.0, 0.38, 0.12) * poente * 0.7;
        cor = mix(cor, ar * 0.9, borda * (0.25 + 0.5 * lado));
        cor += vec3(0.02, 0.05, 0.12) * dif * 0.6;
        // Na beira do disco, o mesmo brilho da atmosfera contra o sol: a borda não fica serrilhada.
        float frente = max(dot(-V, uSol), 0.0);
        float mie = pow(frente, 48.0) * 2.6 + pow(frente, 12.0) * 0.12;
        cor += vec3(1.0, 0.82, 0.6) * mie * pow(1.0 - ndv, 9.0) * smoothstep(-0.35, 0.1, l);
        gl_FragColor = vec4(cor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  grupo.add(superficie);

  // Atmosfera: casca um pouco maior, só o lado de dentro, somando luz em volta do disco. A densidade
  // cai com a altura do raio de visão; a cor vem do lado do sol (azul de dia, laranja no terminador)
  // e de um brilho para frente quando o sol está atrás da borda (o nascer do sol visto da órbita).
  const atmosfera = new THREE.Mesh(new THREE.SphereGeometry(raio * 1.035, 160, 80), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uSol: uniforms.uSol, uR: { value: raio }, uH: { value: raio * 0.0085 } },
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSol; uniform float uR; uniform float uH;
      varying vec3 vW;
      void main() {
        vec3 ro = cameraPosition;
        vec3 rd = normalize(vW - ro);
        float tca = dot(-ro, rd);
        vec3 P = ro + rd * tca;
        float b = length(P);
        float h = max(b - uR, 0.0);
        // Camadas como nas fotos da órbita: rente ao chão o laranja do nascer do sol e o clarão do sol
        // atrás da borda (finos); acima, a faixa azul do dia, que some rápido no preto.
        float hn = h / uH;
        float dens = exp(-hn);
        float rente = exp(-hn * 2.4);
        vec3 n = P / max(b, 1e-4);
        float mu = dot(n, uSol);
        float dia = smoothstep(-0.22, 0.28, mu);
        float poente = exp(-pow((mu + 0.02) / 0.15, 2.0));
        float frente = max(dot(rd, uSol), 0.0);
        vec3 cor = vec3(0.14, 0.42, 1.0) * dens * dia * 1.25;
        cor += vec3(1.0, 0.36, 0.09) * rente * poente * 1.5;
        cor += vec3(1.0, 0.8, 0.55) * rente * (pow(frente, 48.0) * 3.2 + pow(frente, 12.0) * 0.22) * smoothstep(-0.3, 0.05, mu);
        gl_FragColor = vec4(cor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  atmosfera.renderOrder = 2;
  grupo.add(atmosfera);

  return {
    grupo,
    superficie,
    atualizar(t) { uniforms.uTempo.value = t; }
  };
}

/* =====================================================================
   LUA: mosaico de cor e relevo do LRO; luz de Lommel-Seeliger (a Lua real não escurece na borda)
   ===================================================================== */
export function criarLua({ raio, sol, cor, relevo }) {
  const uniforms = {
    uSol: { value: sol }, uCor: { value: cor }, uRelevo: { value: relevo },
    uTexel: { value: new THREE.Vector2(1 / relevo.image.width, 1 / relevo.image.height) }
  };
  const lua = new THREE.Mesh(new THREE.SphereGeometry(raio, 128, 80), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main() {
        vUv = uv;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSol; uniform sampler2D uCor; uniform sampler2D uRelevo; uniform vec2 uTexel;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main() {
        vec3 alb = texture2D(uCor, vUv).rgb;
        // Relevo: diferença central em 4 amostras do mapa de altura (gradiente contínuo, sem degraus)
        // aplicada nas direções leste e norte da esfera.
        vec3 N0 = normalize(vN);
        vec3 leste = normalize(cross(vec3(0.0, 1.0, 0.0), N0) + vec3(1e-5));
        vec3 norte = cross(N0, leste);
        float hl = texture2D(uRelevo, vUv - vec2(uTexel.x, 0.0)).r;
        float hr = texture2D(uRelevo, vUv + vec2(uTexel.x, 0.0)).r;
        float hd = texture2D(uRelevo, vUv - vec2(0.0, uTexel.y)).r;
        float hu = texture2D(uRelevo, vUv + vec2(0.0, uTexel.y)).r;
        vec3 N = normalize(N0 - (leste * (hr - hl) + norte * (hu - hd)) * 2.2);
        vec3 V = normalize(cameraPosition - vW);
        float mu0 = max(dot(N, uSol), 0.0);
        float mu = max(dot(N, V), 0.0);
        float ls = 2.0 * mu0 / (mu0 + mu + 0.0001);
        float luz = mix(mu0, ls, 0.6) * smoothstep(-0.02, 0.06, dot(N0, uSol));
        vec3 cor = alb * luz * 1.45;
        cor += alb * vec3(0.5, 0.6, 0.85) * 0.01;   // luz da Terra no lado escuro
        gl_FragColor = vec4(cor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  return { grupo: lua };
}

/* =====================================================================
   SOL: miolo forte e brilho de lente (o planeta o cobre pela profundidade)
   ===================================================================== */
export function criarSol({ direcao, brilho, estrela }) {
  const grupo = new THREE.Group();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffe3c4', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
  halo.scale.setScalar(200);
  const raios = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrela, color: '#fff4e6', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }));
  raios.scale.setScalar(150);
  const miolo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }));
  miolo.scale.setScalar(22);
  grupo.add(halo, raios, miolo);
  grupo.position.copy(direcao).multiplyScalar(820);
  return {
    grupo,
    /* k: o sol inteiro; comRaios: os raios finos de lente (no banner ficam fracos, para não riscarem
       a borda da Terra). */
    mostrar(k, comRaios = k) {
      grupo.visible = k > 0.01;
      halo.material.opacity = 0.35 * k;
      raios.material.opacity = 0.9 * comRaios;
      miolo.material.opacity = k;
    }
  };
}

/* =====================================================================
   ASTEROIDES: três formatos com crateras, várias cópias (instancing), rocha cinza-amarronzada com
   textura fina. Soltos em volta da Lua; nos Resultados entram em órbita, um atrás do outro.
   ===================================================================== */
function geometriaRocha(semente, detalhe, alongar) {
  const r = sorteio(Math.floor(semente * 1000));
  const geo = new THREE.IcosahedronGeometry(1, detalhe);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  const crateras = [];
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    crateras.push({ c, raio: 0.18 + r() * 0.42, fundo: 0.05 + r() * 0.1 });
  }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 0.78 + ruidoJS(v.x * 1.3 + semente, v.y * 1.3, v.z * 1.3) * 0.42
      + ruidoJS(v.x * 3.1 + semente, v.y * 3.1, v.z * 3.1) * 0.14
      + ruidoJS(v.x * 7 + semente, v.y * 7, v.z * 7) * 0.05;
    for (const k of crateras) {
      const d = Math.acos(Math.min(1, v.dot(k.c))) / k.raio;
      if (d < 1.35) {
        // Tigela com borda levantada.
        h += d < 1 ? -k.fundo * (1 - d * d) : k.fundo * 0.35 * Math.sin((d - 1) / 0.35 * Math.PI);
      }
    }
    v.multiplyScalar(h);
    v.x *= alongar;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function criarAsteroides({ total, lua, raioAnel, desvio, reflexo }) {
  const r = sorteio(19);
  const material = comRelevo(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, metalness: 0.0, envMap: reflexo, envMapIntensity: 0.05 }), { freq: 9, forca: 0.05, oitavas: 4, aspereza: 0.1, chave: 'rocha' });
  const formas = [geometriaRocha(1.3, 3, 1.35), geometriaRocha(7.9, 3, 1.05), geometriaRocha(4.4, 3, 1.6)];
  const porForma = Math.ceil(total / formas.length);
  const malhas = formas.map((g, k) => {
    const n = Math.min(porForma, total - porForma * k);
    const m = new THREE.InstancedMesh(g, material, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    return m;
  });
  const grupo = new THREE.Group();
  malhas.forEach((m) => grupo.add(m));

  const tons = [new THREE.Color('#7d7770'), new THREE.Color('#6a6560'), new THREE.Color('#8a7f72'), new THREE.Color('#5e5a57'), new THREE.Color('#948b80')];
  const rochas = [];
  const cor = new THREE.Color();
  for (let i = 0; i < total; i++) {
    let solta = new THREE.Vector3();
    for (let tentativa = 0; tentativa < 80; tentativa++) {
      solta.set(r() * 2 - 1, (r() * 2 - 1) * 0.5, r() * 2 - 1);
      if (solta.lengthSq() > 1 || solta.lengthSq() < 0.04) continue;
      solta.normalize().multiplyScalar(raioAnel + 5 + Math.pow(r(), 0.8) * 18);
      solta.y *= 0.55;
      solta.add(lua);
      if (!desvio || desvio(solta) > 0) break;
    }
    const angulo = (i / total) * Math.PI * 2 + r() * 0.15;
    const raio = raioAnel + (r() - 0.5) * 3.4;
    const escala = 0.14 + Math.pow(r(), 2.8) * 0.85;
    const malha = Math.min(formas.length - 1, Math.floor(i / porForma));
    cor.copy(tons[Math.floor(r() * tons.length)]).multiplyScalar(0.85 + r() * 0.3);
    malhas[malha].setColorAt(i - malha * porForma, cor);
    rochas.push({
      solta,
      angulo,
      raio,
      alturaAnel: (r() - 0.5) * 0.8,
      escala: new THREE.Vector3(escala * (0.85 + r() * 0.3), escala * (0.75 + r() * 0.3), escala * (0.85 + r() * 0.3)),
      giro: new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28),
      vel: new THREE.Vector3((r() - 0.5) * 0.24, (r() - 0.5) * 0.24, (r() - 0.5) * 0.24),
      // Seis levas, uma por linha da lista; cada leva fecha um sexto do anel (o anel vira uma barra
      // de progresso das viradas).
      atraso: (Math.floor((i / total) * 6) + 0.12) / 6 + r() * 0.045,
      deriva: r() * 6.28,
      malha,
      indice: i - malha * porForma
    });
  }
  malhas.forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });

  const inclinacao = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0, -0.18));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const tmp = new THREE.Vector3();
  const anel = new THREE.Vector3();
  const curva = new THREE.Vector3();
  const liso = (x) => x * x * (3 - 2 * x);

  function atualizar(t, organizar) {
    for (const p of rochas) {
      const k = liso(Math.max(0, Math.min(1, (organizar - p.atraso) / 0.15)));
      tmp.copy(p.solta);
      tmp.x += Math.sin(t * 0.05 + p.deriva) * 0.6;
      tmp.y += Math.cos(t * 0.04 + p.deriva) * 0.4;
      const a = p.angulo + t * 0.035;
      anel.set(Math.cos(a) * p.raio, p.alturaAnel, Math.sin(a) * p.raio).applyQuaternion(inclinacao).add(lua);
      curva.copy(tmp).lerp(anel, k);
      curva.y += Math.sin(k * Math.PI) * 3.5;
      e.set(p.giro.x + t * p.vel.x, p.giro.y + t * p.vel.y, p.giro.z + t * p.vel.z);
      q.setFromEuler(e);
      m4.compose(curva, q, p.escala);
      malhas[p.malha].setMatrixAt(p.indice, m4);
    }
    malhas.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  return { grupo, atualizar };
}

/* ---------- Materiais de nave (compartilhados) ---------- */
function materiaisNave(reflexo) {
  return {
    ouro: comRelevo(new THREE.MeshStandardMaterial({ color: '#c39340', metalness: 1, roughness: 0.34, envMap: reflexo, envMapIntensity: 0.85 }), { freq: 16, forca: 0.0035, oitavas: 2, aspereza: 0.3, chave: 'ouro' }),
    branco: new THREE.MeshStandardMaterial({ color: '#d9dbe0', metalness: 0.05, roughness: 0.55, envMap: reflexo, envMapIntensity: 0.3 }),
    metal: new THREE.MeshStandardMaterial({ color: '#b9bdc6', metalness: 0.95, roughness: 0.32, envMap: reflexo, envMapIntensity: 0.7 }),
    escuro: new THREE.MeshStandardMaterial({ color: '#26282e', metalness: 0.75, roughness: 0.48, envMap: reflexo, envMapIntensity: 0.4 }),
    // Painel solar: vidro azul-escuro que reflete; sem linhas desenhadas.
    painel: new THREE.MeshPhysicalMaterial({ color: '#0b1530', metalness: 0.35, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMap: reflexo, envMapIntensity: 1.1 })
  };
}

/* =====================================================================
   SATÉLITE (banner): corpo em folha dourada, painéis solares, antena e luz piscando
   ===================================================================== */
export function criarSatelite({ reflexo, brilho }) {
  const grupo = new THREE.Group();
  const m = materiaisNave(reflexo);
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 1.15), m.ouro);
  const tampa = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.1), m.branco);
  tampa.position.z = 0.6;
  const braco = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.6, 8), m.metal);
  braco.rotation.z = Math.PI / 2;
  grupo.add(corpo, tampa, braco);
  [-1, 1].forEach((lado) => {
    const asa = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.03, 0.86), m.painel);
    asa.position.x = lado * 1.55;
    const moldura = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.02, 0.9), m.escuro);
    moldura.position.set(lado * 1.55, -0.026, 0);
    grupo.add(moldura, asa);
  });
  const prato = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.06, 0.2, 32, 1, true), m.branco.clone());
  prato.material.side = THREE.DoubleSide;
  prato.rotation.x = -Math.PI / 2;
  prato.position.z = -0.78;
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), m.metal);
  haste.rotation.x = Math.PI / 2;
  haste.position.z = -0.95;
  grupo.add(prato, haste);
  const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  luz.position.set(0, 0.42, 0.45);
  luz.scale.setScalar(0.5);
  grupo.add(luz);
  return {
    grupo,
    pintar(marca) { luz.material.color.copy(marca); },
    atualizar(t) {
      const pisca = Math.pow(Math.max(0, Math.sin(t * 2.4)), 18);
      luz.material.opacity = 0.1 + pisca * 0.9;
      luz.scale.setScalar(0.3 + pisca * 0.45);
    }
  };
}

/* =====================================================================
   SONDA = A CARGA (Etapas e Quem somos): corpo sextavado em folha dourada, prato de antena na
   frente, motor atrás e duas asas solares que recolhem antes de entrar no foguete.
   Eixo da sonda: +z é a frente (prato), -z o motor. Medidas pensadas para caber no canal do meio
   do símbolo da Launch Dev (0,38 de largura): o corpo tem 0,30 de ponta a ponta.
   ===================================================================== */
export function criarSonda({ reflexo, brilho }) {
  const grupo = new THREE.Group();
  const m = materiaisNave(reflexo);
  const corpoGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.46, 6);
  corpoGeo.rotateX(Math.PI / 2);
  const corpo = new THREE.Mesh(corpoGeo, m.ouro);
  const anel = (z, raio, alt, mat) => {
    const g = new THREE.CylinderGeometry(raio, raio, alt, 24);
    g.rotateX(Math.PI / 2);
    const malha = new THREE.Mesh(g, mat);
    malha.position.z = z;
    return malha;
  };
  const tampaFrente = anel(0.24, 0.135, 0.025, m.branco);
  const tampaTras = anel(-0.24, 0.12, 0.03, m.escuro);
  // Prato da antena (parábola) virado para a frente.
  const pratoGeo = new THREE.LatheGeometry([0, 0.03, 0.06, 0.09, 0.11].map((r) => new THREE.Vector2(r, r * r * 2.4)), 28);
  pratoGeo.rotateX(Math.PI / 2);
  const prato = new THREE.Mesh(pratoGeo, m.branco.clone());
  prato.material.side = THREE.DoubleSide;
  prato.position.z = 0.27;
  const alimentador = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), m.metal);
  alimentador.rotation.x = Math.PI / 2;
  alimentador.position.z = 0.33;
  // Motor atrás.
  const sinoGeo = new THREE.LatheGeometry([new THREE.Vector2(0.035, 0), new THREE.Vector2(0.045, -0.04), new THREE.Vector2(0.065, -0.1), new THREE.Vector2(0.075, -0.13)], 20);
  sinoGeo.rotateX(Math.PI / 2);
  const sino = new THREE.Mesh(sinoGeo, m.escuro.clone());
  sino.material.side = THREE.DoubleSide;
  sino.position.z = -0.25;
  grupo.add(corpo, tampaFrente, tampaTras, prato, alimentador, sino);

  // Asas solares: cada uma num braço; "recolher" encolhe a asa para dentro do braço.
  const asas = [];
  [-1, 1].forEach((lado) => {
    const pivo = new THREE.Group();
    pivo.position.x = lado * 0.15;
    const braco = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), m.metal);
    braco.rotation.z = Math.PI / 2;
    braco.position.x = lado * 0.06;
    const asa = new THREE.Group();
    asa.position.x = lado * 0.12;
    const vidro = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.22), m.painel);
    vidro.position.x = lado * 0.31;
    const moldura = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.008, 0.23), m.escuro);
    moldura.position.set(lado * 0.31, -0.009, 0);
    asa.add(moldura, vidro);
    pivo.add(braco, asa);
    grupo.add(pivo);
    asas.push({ pivo, asa, braco });
  });

  // Luz de navegação (cor da marca) e o brilho do motor.
  const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  luz.position.set(0, 0.16, 0.12);
  luz.scale.setScalar(0.16);
  const motor = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#cfe0ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  motor.position.z = -0.42;
  const pluma = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#9fbaff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
  pluma.position.z = -0.62;
  grupo.add(luz, motor, pluma);
  grupo.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  return {
    grupo,
    pintar(marca) { luz.material.color.copy(marca); },
    /* empuxo: 0 a 1 (motor); recolher: 0 a 1 (asas); travada: 0 a 1 (luz fixa quando encaixa). */
    atualizar(t, { empuxo = 0, recolher = 0, travada = 0 } = {}) {
      const f = 0.85 + Math.sin(t * 29) * 0.08 + Math.sin(t * 13) * 0.06;
      motor.scale.setScalar((0.08 + empuxo * 0.28) * f);
      motor.material.opacity = empuxo > 0.01 ? 0.5 + empuxo * 0.5 : 0;
      pluma.scale.set((0.1 + empuxo * 0.35) * f, (0.1 + empuxo * 0.35) * f, 1);
      pluma.material.opacity = empuxo * 0.3;
      motor.visible = pluma.visible = empuxo > 0.01;
      const k = Math.max(0.001, 1 - recolher);
      asas.forEach(({ asa, braco }) => {
        asa.scale.set(k, 1, 1);
        asa.visible = k > 0.01;
        braco.scale.set(1, Math.max(0.001, 1 - recolher * 0.8), 1);
      });
      const pisca = Math.pow(Math.max(0, Math.sin(t * 2.8)), 14);
      luz.material.opacity = travada > 0 ? 0.55 + travada * 0.45 : 0.15 + pisca * 0.85;
      luz.scale.setScalar(travada > 0 ? 0.14 : 0.1 + pisca * 0.12);
    }
  };
}

/* =====================================================================
   TRAJETÓRIA (Etapas): linha fina tracejada à frente, trecho percorrido aceso na cor da marca e
   cinco balizas de navegação (a sexta parada é o próprio foguete).
   ===================================================================== */
export function criarRota({ pontos, brilho, reflexo, balizas = 5, ladoBaliza = new THREE.Vector3(0.8, 0, 0.6) }) {
  const grupo = new THREE.Group();
  const curva = new THREE.CatmullRomCurve3(pontos, false, 'centripetal');
  const SEG = 700;
  const RAD = 6;
  const amostras = curva.getSpacedPoints(900);
  const tracejado = new THREE.Line(new THREE.BufferGeometry().setFromPoints(amostras), new THREE.LineDashedMaterial({ color: '#ffffff', dashSize: 0.32, gapSize: 0.42, transparent: true, opacity: 0.3, depthWrite: false }));
  tracejado.computeLineDistances();
  const geoAcesa = new THREE.TubeGeometry(curva, SEG, 0.012, RAD, false);
  const acesa = new THREE.Mesh(geoAcesa, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const geoHalo = new THREE.TubeGeometry(curva, SEG, 0.045, RAD, false);
  const halo = new THREE.Mesh(geoHalo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending }));
  grupo.add(tracejado, halo, acesa);

  // Em que ponto da curva (0 a 1) fica cada ponto de controle.
  const finas = curva.getSpacedPoints(2000);
  const naCurva = pontos.map((p) => {
    let melhor = 0, dist = Infinity;
    finas.forEach((a, i) => { const d = a.distanceToSquared(p); if (d < dist) { dist = d; melhor = i; } });
    return melhor / 2000;
  });

  // Balizas: boia pequena com antena e uma luz que pisca (branca antes, cor da marca depois de visitada).
  const metal = new THREE.MeshStandardMaterial({ color: '#9aa0aa', metalness: 0.9, roughness: 0.35, envMap: reflexo, envMapIntensity: 0.6 });
  const branco = new THREE.MeshStandardMaterial({ color: '#d8dadf', metalness: 0.1, roughness: 0.5, envMap: reflexo, envMapIntensity: 0.3 });
  const farois = pontos.slice(0, balizas).map((p, i) => {
    const g = new THREE.Group();
    g.position.copy(p).addScaledVector(ladoBaliza, 1.5).add(new THREE.Vector3(0, -0.35, 0));
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 12), metal);
    const topo = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 12), branco);
    topo.position.y = 0.15;
    const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5), metal);
    antena.position.y = 0.34;
    const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
    luz.position.y = 0.52;
    luz.scale.setScalar(0.5);
    const pulso = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    pulso.position.y = 0.52;
    g.rotation.y = i * 1.3;
    g.add(corpo, topo, antena, luz, pulso);
    grupo.add(g);
    return { g, luz, pulso };
  });

  const total = geoAcesa.index.count;
  const porSeg = RAD * 6;
  let marca = new THREE.Color('#14d8ff');
  const branca = new THREE.Color('#ffffff');

  return {
    grupo,
    curva,
    naCurva,
    pintar(m) {
      marca = m.clone();
      acesa.material.color.copy(m).lerp(branca, 0.25);
      halo.material.color.copy(m);
    },
    /* u: posição da sonda na curva (0 a 1); passo: em que parada ela está (0 a 5, com fração). */
    atualizar(t, u, passo, camera, ver = 1) {
      tracejado.material.opacity = 0.3 * ver;
      acesa.material.opacity = ver;
      halo.material.opacity = 0.08 * ver;
      const n = Math.max(0, Math.min(total, Math.floor(u * SEG) * porSeg));
      geoAcesa.setDrawRange(0, n);
      geoHalo.setDrawRange(0, n);
      acesa.visible = halo.visible = n > 0;
      farois.forEach((f, i) => {
        const chegou = passo >= i - 0.02;
        const desde = passo - i;
        const pisca = Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.7)), 12);
        f.luz.material.color.copy(chegou ? marca : branca);
        f.luz.material.opacity = (chegou ? 0.85 : 0.12 + pisca * 0.5) * ver;
        f.luz.scale.setScalar(chegou ? 0.7 : 0.35 + pisca * 0.3);
        const k = desde >= 0 && desde < 0.6 ? desde / 0.6 : -1;
        f.pulso.visible = k >= 0;
        if (k >= 0) {
          f.pulso.scale.setScalar(0.3 + k * 1.6);
          f.pulso.material.opacity = (1 - k) * 0.6 * ver;
          f.pulso.material.color.copy(marca);
          if (camera) f.pulso.quaternion.copy(camera.quaternion);
        }
      });
    }
  };
}

/* =====================================================================
   PLATAFORMA DE LANÇAMENTO (Quem somos): estação com deque de aço, anel de lançamento sobre o fosso
   das chamas, torre de serviço com o braço que segura a carga, três garras na base e holofotes
   embutidos. O foguete fica no centro (y = 0 é o topo do deque).
   ===================================================================== */
export function criarPlataforma({ reflexo, brilho }) {
  const grupo = new THREE.Group();
  const aco = comRelevo(new THREE.MeshStandardMaterial({ color: '#3a3e46', metalness: 0.85, roughness: 0.52, envMap: reflexo, envMapIntensity: 0.35 }), { freq: 3.2, forca: 0.004, oitavas: 3, aspereza: 0.25, chave: 'aco' });
  const acoEscuro = new THREE.MeshStandardMaterial({ color: '#1d2026', metalness: 0.8, roughness: 0.55, envMap: reflexo, envMapIntensity: 0.25 });
  const claro = new THREE.MeshStandardMaterial({ color: '#7b8089', metalness: 0.9, roughness: 0.4, envMap: reflexo, envMapIntensity: 0.45 });
  const queimado = new THREE.MeshStandardMaterial({ color: '#121214', metalness: 0.5, roughness: 0.85 });

  const deque = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.0, 0.26, 64), aco);
  deque.position.y = -0.13;
  const placa = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.82, 64), acoEscuro);
  placa.rotation.x = -Math.PI / 2;
  placa.position.y = 0.002;
  const anelBase = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.32, 0.09, 64), claro);
  anelBase.position.y = 0.045;
  const fosso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.095, 48), queimado);
  fosso.position.y = 0.05;
  [deque, placa, anelBase].forEach((m) => { m.receiveShadow = true; });
  grupo.add(deque, placa, anelBase, fosso);

  // Embaixo: corpo da estação, anel de equipamentos e radiadores brancos.
  const casco = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 1.1, 1.3, 48), acoEscuro);
  casco.position.y = -0.91;
  const modulo = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.4, 32), aco);
  modulo.position.y = -2.25;
  const fundo = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 0.35, 32), acoEscuro);
  fundo.position.y = -3.12;
  grupo.add(casco, modulo, fundo);

  // Luzes de aviso na borda do deque (âmbar; na reta final, cor da marca).
  const avisos = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffb347', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(Math.cos(a) * 2.86, 0.04, Math.sin(a) * 2.86);
    s.scale.setScalar(0.22);
    grupo.add(s);
    avisos.push(s);
  }

  // Torre de serviço (atrás, à direita do foguete visto de frente, longe do texto): núcleo, quatro
  // trilhos e plataformas em três alturas.
  const torre = new THREE.Group();
  torre.position.set(2.05, 0, -0.95);
  const nucleo = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.3, 0.24), acoEscuro);
  nucleo.position.y = 2.15;
  torre.add(nucleo);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => {
    const trilho = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.4, 6), claro);
    trilho.position.set(x * 0.19, 2.2, z * 0.19);
    torre.add(trilho);
  });
  [1.05, 2.25, 3.45].forEach((y) => {
    const piso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), aco);
    piso.position.y = y;
    torre.add(piso);
  });
  const topoTorre = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), claro);
  topoTorre.position.y = 4.75;
  const farolTorre = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  farolTorre.position.y = 5.12;
  farolTorre.scale.setScalar(0.5);
  torre.add(topoTorre, farolTorre);
  grupo.add(torre);

  // Braço de serviço: sai da torre e encosta na lateral do foguete na altura da carga; gira para
  // longe antes da ignição.
  const braco = new THREE.Group();
  braco.position.set(2.05, 1.5, -0.95);
  const vigaComp = 1.55;
  const viga = new THREE.Mesh(new THREE.BoxGeometry(vigaComp, 0.09, 0.12), claro);
  viga.position.x = vigaComp / 2;
  const ponteira = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.2), acoEscuro);
  ponteira.position.x = vigaComp;
  const mangueira = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, vigaComp, 6), acoEscuro);
  mangueira.rotation.z = Math.PI / 2;
  mangueira.position.set(vigaComp / 2, -0.07, 0);
  braco.add(viga, ponteira, mangueira);
  // Aponta para a lateral direita do foguete (x ≈ 0,82, z ≈ 0).
  braco.rotation.y = Math.atan2(-0.95, 0.82 - 2.05);
  grupo.add(braco);
  const bracoGiro0 = braco.rotation.y;

  // Três garras em volta da base: inclinadas para o foguete; abrem antes da ignição.
  const garras = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.24), acoEscuro);
    base.position.set(Math.cos(a) * 1.18, 0.12, Math.sin(a) * 1.18);
    base.rotation.y = -a;
    grupo.add(base);
    const pivo = new THREE.Group();
    pivo.position.set(Math.cos(a) * 1.18, 0.16, Math.sin(a) * 1.18);
    pivo.rotation.y = -a;
    const haste = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.1), claro);
    haste.position.y = 0.25;
    const ponta = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.1), claro);
    ponta.position.set(-0.05, 0.49, 0);
    pivo.add(haste, ponta);
    grupo.add(pivo);
    garras.push(pivo);
  }

  // Holofotes embutidos no deque, apontados para o foguete (as luzes de verdade ficam no mundo.js).
  const holofotes = [];
  [[-1.65, 1.3], [1.75, 1.15]].forEach(([x, z]) => {
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 20), acoEscuro);
    aro.position.set(x, 0.015, z);
    const lente = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#fff1dc', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
    lente.position.set(x, 0.06, z);
    lente.scale.setScalar(0.2);
    grupo.add(aro, lente);
    holofotes.push({ posicao: new THREE.Vector3(x, 0.16, z), lente });
  });

  grupo.traverse((o) => { if (o.isMesh && o !== deque && o !== placa) o.castShadow = true; });
  const corAviso = new THREE.Color('#ffb347');
  let marca = new THREE.Color('#14d8ff');

  return {
    grupo,
    holofotes,
    pintar(m) { marca = m.clone(); farolTorre.material.color.copy(m); },
    /* soltar: 0 a 1 (garras abrem); bracoFora: 0 a 1 (braço gira para longe); pronto: 0 a 1 (avisos
       passam do âmbar para a cor da marca); luzHolofote: 0 a 1. */
    atualizar(t, { soltar = 0, bracoFora = 0, pronto = 0, luzHolofote = 1 } = {}) {
      garras.forEach((g) => { g.rotation.z = 0.16 - soltar * 0.95; });
      braco.rotation.y = bracoGiro0 - bracoFora * 1.25;
      farolTorre.material.opacity = 0.2 + Math.pow(Math.max(0, Math.sin(t * 2.1)), 16) * 0.8;
      avisos.forEach((s, i) => {
        const p = Math.pow(Math.max(0, Math.sin(t * 3 - i * 0.45)), 6);
        s.material.color.copy(corAviso).lerp(marca, pronto);
        s.material.opacity = 0.25 + p * 0.6 + pronto * 0.15;
      });
      holofotes.forEach((h) => { h.lente.material.opacity = 0.9 * luzHolofote; });
    }
  };
}

/* =====================================================================
   FOGUETE: o símbolo da Launch Dev extrudado + o motor na abertura de baixo e o adaptador da carga
   ===================================================================== */
export async function geometriaSimbolo(altura = 3, profundidade = 120) {
  const simbolo = document.getElementById('marca');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1536">' + simbolo.innerHTML + '</svg>';
  const dados = new SVGLoader().parse(svg);
  const partes = [];
  for (const caminho of dados.paths) {
    await ceder();
    const f = caminho.toShapes(true);
    partes.push(new THREE.ExtrudeGeometry(f, {
      depth: profundidade, bevelEnabled: true, bevelThickness: 18, bevelSize: 13, bevelSegments: 4, curveSegments: 10
    }));
  }
  const geo = mergeGeometries(partes, false);
  geo.computeBoundingBox();
  const caixa = geo.boundingBox.clone();
  const escala = altura / (caixa.max.y - caixa.min.y);
  // O SVG tem y para baixo: inverter y e z (duas inversões = rotação; as faces não viram do avesso).
  geo.translate(-(caixa.min.x + caixa.max.x) / 2, -caixa.max.y, -(caixa.min.z + caixa.max.z) / 2);
  geo.scale(escala, -escala, -escala);
  geo.computeBoundingBox();
  partes.forEach((p) => p.dispose());
  // y (do chão) de uma altura do SVG (y para baixo).
  const ySvg = (y) => (caixa.max.y - y) * escala;
  return {
    geo,
    altura,
    escala,
    // Saída do motor (a chama nasce aqui) e o centro do canal onde a carga encaixa.
    bocal: new THREE.Vector3(0, 0.05, 0),
    carga: new THREE.Vector3(0, ySvg(800), 0),
    ySvg
  };
}

/* Motor (sino) na abertura em V embaixo do símbolo + adaptador que liga o motor à carga. */
export function criarMotor({ reflexo, ySvg, cargaY }) {
  const grupo = new THREE.Group();
  const topo = ySvg(1030);
  const perfil = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    perfil.push(new THREE.Vector2(0.075 + 0.25 * Math.pow(k, 1.6), topo - k * (topo - 0.05)));
  }
  // De baixo para cima: assim as faces de fora ficam viradas para fora.
  const sinoGeo = new THREE.LatheGeometry(perfil.reverse(), 40);
  const metal = new THREE.MeshStandardMaterial({ color: '#7a7168', metalness: 0.75, roughness: 0.34, envMap: reflexo, envMapIntensity: 0.8 });
  const sino = new THREE.Mesh(sinoGeo, metal);
  const dentro = new THREE.Mesh(sinoGeo, new THREE.MeshStandardMaterial({ color: '#1a1716', metalness: 0.6, roughness: 0.6, side: THREE.BackSide, emissive: new THREE.Color('#ff7a2a'), emissiveIntensity: 0 }));
  // Câmara de combustão e turbobomba (escondidas em parte no canal).
  const camara = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 24), metal);
  camara.position.y = topo + 0.08;
  // Adaptador: do topo da câmara até o motor da carga (a sonda encaixa por cima dele).
  const baseAdaptador = topo + 0.16;
  const topoAdaptador = cargaY - 0.36;
  const adaptador = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, Math.max(0.02, topoAdaptador - baseAdaptador), 6), new THREE.MeshStandardMaterial({ color: '#2a2c31', metalness: 0.7, roughness: 0.45, envMap: reflexo, envMapIntensity: 0.4 }));
  adaptador.position.y = (baseAdaptador + topoAdaptador) / 2;
  grupo.add(sino, dentro, camara, adaptador);
  grupo.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    grupo,
    aquecer(k) { dentro.material.emissiveIntensity = k * 2.2; }
  };
}

/* Chama: dois cones aditivos (núcleo branco-amarelado com os "diamantes" de choque e borda
   alaranjada). Cores reais do fogo; não muda com a cor da marca. */
const CHAMA_VERT = /* glsl */`
varying vec2 vUv; varying float vFrente;
void main() {
  vUv = uv;
  vFrente = abs(normalize(normalMatrix * normal).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const CHAMA_FRAG = /* glsl */`
uniform vec3 uNucleo; uniform vec3 uBorda; uniform float uForca; uniform float uTempo; uniform float uDiamantes;
varying vec2 vUv; varying float vFrente;
void main() {
  float ao = vUv.y;
  float tremor = 0.86 + 0.14 * sin(uTempo * 37.0 + ao * 15.0 + vUv.x * 9.0);
  vec3 cor = mix(uNucleo, uBorda, smoothstep(0.0, 0.75, ao));
  float diamante = 1.0 + uDiamantes * pow(abs(cos(ao * 3.14159 * 6.0)), 8.0) * (1.0 - smoothstep(0.1, 0.55, ao)) * 0.9;
  float a = pow(1.0 - ao, 1.4) * pow(vFrente, 1.2) * uForca * tremor * diamante;
  gl_FragColor = vec4(cor * diamante, a);
  #include <colorspace_fragment>
}`;

export function criarChama() {
  const grupo = new THREE.Group();
  const cone = (raio, alt) => {
    const g = new THREE.ConeGeometry(raio, alt, 28, 1, true);
    g.rotateX(Math.PI);
    g.translate(0, -alt / 2, 0);
    return g;
  };
  const mat = (nucleo, borda, diamantes) => new THREE.ShaderMaterial({
    vertexShader: CHAMA_VERT,
    fragmentShader: CHAMA_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uNucleo: { value: new THREE.Color(nucleo) }, uBorda: { value: new THREE.Color(borda) }, uForca: { value: 0 }, uTempo: { value: 0 }, uDiamantes: { value: diamantes } }
  });
  const nucleo = new THREE.Mesh(cone(0.17, 1.6), mat('#fffaf0', '#ffd08a', 1));
  const borda = new THREE.Mesh(cone(0.34, 3.0), mat('#ffd9a8', '#ff6a1c', 0));
  nucleo.renderOrder = borda.renderOrder = 6;
  grupo.add(borda, nucleo);
  grupo.atualizar = (forca, tempo) => {
    const tremor = 1 + Math.sin(tempo * 31) * 0.06 + Math.sin(tempo * 17.3) * 0.05;
    const comp = (0.3 + forca * 1.1) * tremor;
    nucleo.scale.set(0.8 + forca * 0.35, comp * 0.9, 0.8 + forca * 0.35);
    borda.scale.set(0.8 + forca * 0.5, comp, 0.8 + forca * 0.5);
    [nucleo, borda].forEach((m) => {
      m.material.uniforms.uForca.value = forca > 0.01 ? 0.35 + forca * 0.55 : 0;
      m.material.uniforms.uTempo.value = tempo;
    });
    grupo.visible = forca > 0.01;
  };
  return grupo;
}
