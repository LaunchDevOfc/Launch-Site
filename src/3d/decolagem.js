/* =====================================================================
   DECOLAGEM: fumaça, faíscas, clarão e a luz do fogo (Three.js r186)
   Tudo segue a rolagem e volta igual ao rolar para cima: cada nuvem de fumaça tem um "momento de
   saída" (e0, na escala da decolagem, de 5 a 6) e a idade dela é só e - e0. Nada é acumulado quadro
   a quadro, então pular de uma vez para o meio da decolagem mostra o mesmo que rolar devagar.
   - Nuvem da plataforma: na ignição a fumaça se espalha para os lados, rente à base.
   - Rastro: cada nuvem nasce onde o bocal estava naquele momento e fica para trás, abrindo e sumindo.
   - Faíscas: correm do bocal para baixo (estas seguem o relógio, não a rolagem).
   - Clarão e luz laranja na saída do motor, que acendem o deque e a parte de baixo do foguete.
   ===================================================================== */
import { THREE, texturaBrilho, sorteio } from './pecas.js';

const VERT = /* glsl */`
attribute float aTam;
attribute float aAlfa;
attribute float aCalor;
attribute float aGiro;
uniform float uEscala;
varying float vAlfa;
varying float vCalor;
varying float vGiro;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aTam * uEscala / -mv.z;
  gl_Position = projectionMatrix * mv;
  vAlfa = aAlfa;
  vCalor = aCalor;
  vGiro = aGiro;
}`;

const FRAG = /* glsl */`
uniform sampler2D uMapa;
uniform vec3 uFria;
uniform vec3 uQuente;
varying float vAlfa;
varying float vCalor;
varying float vGiro;
void main() {
  if (vAlfa < 0.003) discard;
  vec2 c = gl_PointCoord - 0.5;
  float s = sin(vGiro);
  float k = cos(vGiro);
  c = mat2(k, -s, s, k) * c + 0.5;
  float a = texture2D(uMapa, c).a;
  gl_FragColor = vec4(mix(uFria, uQuente, vCalor), a * vAlfa);
  #include <colorspace_fragment>
}`;

// Tufo de fumaça: vários círculos suaves sobrepostos, com a borda apagada.
function texturaFumaca() {
  const t = 128;
  const tela = document.createElement('canvas');
  tela.width = tela.height = t;
  const ctx = tela.getContext('2d');
  const r = sorteio(5);
  // Bolhas grandes e pequenas sobrepostas: borda irregular, como um rolo de fumaça.
  for (let i = 0; i < 46; i++) {
    const grande = i < 14;
    const x = t / 2 + (r() - 0.5) * t * (grande ? 0.36 : 0.6);
    const y = t / 2 + (r() - 0.5) * t * (grande ? 0.36 : 0.6);
    const raio = t * (grande ? 0.16 + r() * 0.18 : 0.05 + r() * 0.09);
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, grande ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, t, t);
  }
  ctx.globalCompositeOperation = 'destination-in';
  const m = ctx.createRadialGradient(t / 2, t / 2, t * 0.18, t / 2, t / 2, t / 2);
  m.addColorStop(0, 'rgba(0,0,0,1)');
  m.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = m;
  ctx.fillRect(0, 0, t, t);
  return new THREE.CanvasTexture(tela);
}

function nuvemDePontos(n, mapa, fria, quente, aditivo) {
  const geo = new THREE.BufferGeometry();
  const atrib = (nome, tam) => {
    const a = new THREE.BufferAttribute(new Float32Array(n * tam), tam);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(nome, a);
    return a;
  };
  const pos = atrib('position', 3);
  const tam = atrib('aTam', 1);
  const alfa = atrib('aAlfa', 1);
  const calor = atrib('aCalor', 1);
  const giro = atrib('aGiro', 1);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uMapa: { value: mapa },
      uEscala: { value: 400 },
      uFria: { value: new THREE.Color(fria) },
      uQuente: { value: new THREE.Color(quente) }
    }
  });
  const pontos = new THREE.Points(geo, mat);
  pontos.frustumCulled = false;
  pontos.renderOrder = aditivo ? 4 : 3;
  return { pontos, pos, tam, alfa, calor, giro, mat };
}

const limitar = (x) => Math.max(0, Math.min(1, x));

export function criarDecolagem() {
  const grupo = new THREE.Group();
  const brilhoTex = texturaBrilho();
  const r = sorteio(42);

  // ---------- Fumaça: nuvem da plataforma + rastro ----------
  const N_BASE = 34;
  const N_RASTRO = 84;
  const fumaca = nuvemDePontos(N_BASE + N_RASTRO, texturaFumaca(), '#c9c6c2', '#ffa860', false);
  const nuvens = [];
  for (let i = 0; i < N_BASE; i++) {
    // O jato bate no fosso e a fumaça sai rente ao deque, em todas as direções.
    const a = r() * Math.PI * 2;
    nuvens.push({
      base: true,
      e0: 5.03 + Math.pow(r(), 1.4) * 0.5,
      dx: Math.cos(a),
      dz: Math.sin(a),
      raio: 0.9 + r() * 2.1,
      s0: 0.5 + r() * 0.55,
      vida: 0.75 + r() * 0.45,
      g0: r() * 6.28,
      gv: (r() - 0.5) * 3
    });
  }
  for (let j = 0; j < N_RASTRO; j++) {
    nuvens.push({
      base: false,
      e0: 5.36 + (j / N_RASTRO) * 0.6 + r() * 0.008,
      dx: (r() - 0.5) * 0.5,
      dz: (r() - 0.5) * 0.6,
      s0: 0.42 + r() * 0.4,
      vida: 0.42 + r() * 0.3,
      g0: r() * 6.28,
      gv: (r() - 0.5) * 2.5
    });
  }
  grupo.add(fumaca.pontos);

  // ---------- Faíscas ----------
  const N_FAISCAS = 48;
  const faiscas = nuvemDePontos(N_FAISCAS, brilhoTex, '#ff8a3c', '#fff3d6', true);
  const fagulhas = [];
  for (let i = 0; i < N_FAISCAS; i++) {
    fagulhas.push({
      fase: r(),
      vel: 1.6 + r() * 1.6,
      vx: (r() - 0.5) * 2.6,
      vy: -(1.4 + r() * 2.6),
      vz: (r() - 0.5) * 1.2,
      t0: 0.05 + r() * 0.08
    });
  }
  grupo.add(faiscas.pontos);

  // ---------- Clarão e luz do fogo ----------
  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({
    map: brilhoTex, color: '#ff9a50', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0
  }));
  clarao.renderOrder = 5;
  grupo.add(clarao);
  const luz = new THREE.PointLight('#ffa060', 0, 0, 2);
  grupo.add(luz);

  const plataforma = new THREE.Vector3();
  const saida = new THREE.Vector3();
  const agora = new THREE.Vector3();

  /* e: progresso da decolagem (5 = ignição, 6 = fim do Quem somos); t: relógio; s: escala da logo (mundo por unidade da logo);
     bocalEm(e, alvo): onde o bocal estava no progresso e; forca: força da chama (0 a ~1,8);
     faisca: quantidade de faíscas (0 a 1); sumir: 0 a 1 (some depois das Etapas);
     desloc: quanto tudo subiu com a página depois das Etapas; escalaPx: pixels por unidade a 1 de distância. */
  function atualizar({ e, t, s, bocalEm, forca, faisca, sumir, desloc, escalaPx }) {
    fumaca.mat.uniforms.uEscala.value = escalaPx;
    faiscas.mat.uniforms.uEscala.value = escalaPx;
    bocalEm(5.3, plataforma);
    bocalEm(Math.min(e, 6), agora);
    const ver = 1 - sumir;
    let algum = false;

    for (let i = 0; i < nuvens.length; i++) {
      const d = nuvens[i];
      const idade = e - d.e0;
      if (idade <= 0 || ver <= 0) { fumaca.alfa.array[i] = 0; continue; }
      let x, y, z, tam, alfa, calor;
      if (d.base) {
        const k = 1 - Math.exp(-idade * 6);
        x = plataforma.x + d.dx * d.raio * k * s;
        y = plataforma.y + (0.06 + 0.2 * k + idade * 0.5) * s;
        z = plataforma.z + d.dz * d.raio * k * s;
        tam = s * (d.s0 * (0.55 + 2.3 * k) + idade * 0.9);
        alfa = Math.min(1, idade / 0.04) * Math.pow(1 - limitar(idade / d.vida), 1.4) * 0.85;
        calor = Math.max(0, 1 - idade * 4) * 0.85;
      } else {
        bocalEm(d.e0, saida);
        const k = 1 - Math.exp(-idade * 7);
        x = saida.x + d.dx * s * (0.25 + idade * 1.4);
        y = saida.y - (0.8 * k + idade * 0.25) * s;
        z = saida.z + d.dz * s * 0.6;
        tam = s * (d.s0 * (0.6 + 2.2 * k) + idade * 1.6);
        alfa = Math.min(1, idade / 0.025) * Math.pow(1 - limitar(idade / d.vida), 1.3) * 0.62;
        calor = Math.max(0, 1 - idade * 7);
      }
      fumaca.pos.array[i * 3] = x;
      fumaca.pos.array[i * 3 + 1] = y + desloc;
      fumaca.pos.array[i * 3 + 2] = z;
      fumaca.tam.array[i] = tam;
      fumaca.alfa.array[i] = alfa * ver;
      fumaca.calor.array[i] = calor;
      fumaca.giro.array[i] = d.g0 + idade * d.gv;
      if (alfa * ver > 0.003) algum = true;
    }

    for (let i = 0; i < N_FAISCAS; i++) {
      const f = fagulhas[i];
      const tt = (t * f.vel + f.fase) % 1;
      const a = tt * 0.45;
      faiscas.pos.array[i * 3] = agora.x + f.vx * a * s;
      faiscas.pos.array[i * 3 + 1] = agora.y + (f.vy * a - 2.4 * a * a) * s + desloc;
      faiscas.pos.array[i * 3 + 2] = agora.z + f.vz * a * s;
      faiscas.tam.array[i] = s * f.t0 * (1.4 - tt);
      faiscas.alfa.array[i] = faisca * ver * (1 - tt) * (tt > 0.02 ? 1 : 0);
      faiscas.calor.array[i] = 1 - tt;
      faiscas.giro.array[i] = 0;
    }
    faiscas.pontos.visible = faisca * ver > 0.01;

    [fumaca, faiscas].forEach((n) => {
      n.pos.needsUpdate = true;
      n.tam.needsUpdate = true;
      n.alfa.needsUpdate = true;
      n.calor.needsUpdate = true;
      n.giro.needsUpdate = true;
    });
    fumaca.pontos.visible = algum;

    const f = Math.min(1, forca / 1.6);
    clarao.position.set(agora.x, agora.y - 0.45 * s + desloc, agora.z);
    clarao.scale.setScalar(s * (1.4 + 3.2 * f));
    clarao.material.opacity = Math.min(0.75, forca * 0.5) * ver;
    clarao.visible = clarao.material.opacity > 0.01;
    luz.position.set(agora.x, agora.y - 0.35 * s + desloc, agora.z);
    luz.intensity = forca * 18 * ver;

    return algum || clarao.visible || faiscas.pontos.visible;
  }

  return { grupo, atualizar };
}
