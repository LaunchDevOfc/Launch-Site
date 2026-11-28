/* =====================================================================
   O MUNDO 3D DA LAUNCH DEV (Three.js r186), rodada 9 (22/11/2026): mais realista e em sequência
   Um mundo só, atrás da página inteira. A rolagem nativa é a fonte da verdade: cada posição da
   página monta sempre a mesma cena, rolando para baixo, para cima ou pulando de uma vez.

   A missão, na ordem da página:
     inicio      em órbita baixa sobre a Terra, de noite, com o sol nascendo atrás da borda
     servicos    a câmera sobe; embaixo, a sonda (a carga) espera na partida
     etapas      a seção para; a sonda percorre a trajetória de baliza em baliza e, na sexta
                 etapa, vai direto para o foguete na plataforma e encaixa no canal do meio
     sobre       a plataforma: o braço de serviço sai, as garras abrem, ignição e decolagem
     resultados  a câmera vira para a Lua: os asteroides soltos entram em órbita, um a um
     faq         a câmera se afasta
     contato     de volta à Terra, com o sol nascendo

   Escala: 1 unidade ≈ 1 m na plataforma (o foguete tem 3). Terra com raio 20 e Lua com 7: fora de
   escala de propósito, para caberem no mesmo quadro.
   ===================================================================== */
import {
  THREE, ceder, texturaBrilho, texturaEstrela, criarReflexo, criarCeu, criarPlaneta, criarLua,
  criarSol, criarAsteroides, criarSatelite, criarSonda, criarRota, criarPlataforma, geometriaSimbolo, criarMotor,
  criarChama, comRelevo
} from './pecas.js';
import { criarDecolagem } from './decolagem.js';
import { medidas, aoMedir, sondaNaRota, viradas, decolagem, CHEGADA_LUA } from '../rolagem.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const limitar = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const liso = (x) => { x = limitar(x); return x * x * (3 - 2 * x); };
const lisoMais = (x) => { x = limitar(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const saida = (x) => { x = limitar(x); return 1 - Math.pow(1 - x, 3); };
const faixa = (x, de, ate) => limitar((x - de) / (ate - de));
const amortecer = (atual, alvo, forca, dt) => atual + (alvo - atual) * (1 - Math.exp(-forca * dt));

/* ---------- Geografia ---------- */
const CIMA = V(0, 1, 0);
// O sol fica logo abaixo da borda da Terra vista do banner (nascer do sol).
const SOL = V(-0.3, -0.1, -0.95).normalize();
// Perto da plataforma, a luz das peças vem um pouco mais do alto (sombra visível no deque). A Lua e a
// Terra seguem o SOL de verdade; a diferença não aparece.
const SOL_PLATAFORMA = V(-0.3, 0.55, -0.95).normalize();
const PLANETA_RAIO = 20;
// Rumo da missão (da Terra para a plataforma) e o lado direito de quem olha ao longo dele.
const RUMO = V(-0.6, 0, 0.8);
const DIREITA = new THREE.Vector3().crossVectors(RUMO, CIMA).normalize();
const P0 = V(-6, 23, 14);
const em = (d, cima = 0, dir = 0) => P0.clone().addScaledVector(RUMO, d).addScaledVector(CIMA, cima).addScaledVector(DIREITA, dir);
const PLATAFORMA = em(78, 5, 0);
const BALIZAS = [em(0), em(16, 3, -1.5), em(32, 5, -2.5), em(48, 6, -1.5), em(62, 6.5, 1.2)];
// O foguete fica de frente para quem chega, girado 0,3 para mostrar a espessura.
const FRENTE = RUMO.clone().negate().applyAxisAngle(CIMA, 0.3);
const GIRO_FOGUETE = Math.atan2(FRENTE.x, FRENTE.z);
const LUA = PLATAFORMA.clone().addScaledVector(RUMO, 40).addScaledVector(CIMA, 8).addScaledVector(DIREITA, 6);
const LUA_RAIO = 7;
const FOGUETE_ALTURA = 3;
// Brasil (perto de São Paulo) no lado escuro, na parte de baixo do banner.
const BRASIL = { lat: -21, lon: -46 };
const BRASIL_NO_BANNER = V(0.03, 0.963, 0.268).normalize();
// Fim da página: o lado da Terra oposto ao sol (a Terra fica escura, com um anel de luz em volta) e a
// direita de quem olha para ela dali.
const ANTISOL = SOL.clone().negate();
const DIR_ANTISOL = new THREE.Vector3().crossVectors(SOL, CIMA).normalize();
const atras = (d, cima = 0, dir = 0) => ANTISOL.clone().multiplyScalar(d).addScaledVector(CIMA, cima).addScaledVector(DIR_ANTISOL, dir);

/* ---------- Poses da câmera ----------
   pos/alvo/fov; dx: deslocamento da lente para a direita (o assunto fica à direita do texto no
   computador); veu: força do véu do texto. No celular (cel): dx, dy (o assunto sobe, o texto fica
   embaixo) e recuo (a câmera se afasta do alvo nessa proporção). */
const pose = (pos, alvo, fov, dx, veu, cel = [0, 0.13, 1]) => ({ pos, alvo, fov, dx, veu, cdx: cel[0], cdy: cel[1], crec: cel[2] });
const POSES = {
  inicio: pose(V(0, 20.7, 14.2), V(-5, 23.6, -6), 46, 0, 0.55, [0, 0, 1]),
  servicos: pose(V(-1.5, 28.5, 3.5), em(4, -1.5, 0), 46, 0.12, 0.6, [0, 0.12, 1]),
  resultados: pose(LUA.clone().addScaledVector(RUMO, -31).addScaledVector(CIMA, 12).addScaledVector(DIREITA, -9), LUA.clone().addScaledVector(CIMA, -1.5), 42, 0.2, 1, [0, 0.3, 1.5]),
  // Durante as viradas a câmera dá a volta devagar em torno da Lua (o anel vai se fechando).
  resultados2: pose(LUA.clone().addScaledVector(RUMO, -27).addScaledVector(CIMA, 9).addScaledVector(DIREITA, -17), LUA.clone().addScaledVector(CIMA, -1), 42, 0.2, 1, [0, 0.3, 1.5]),
  // Dúvidas: a câmera deixa a Lua e volta para casa; a Terra, escura e com as cidades acesas, cresce embaixo.
  faq: pose(atras(118, 34, -46), atras(0, 16, -10), 44, -0.12, 0.7, [0, 0.12, 1.15]),
  // Contato: de frente para o lado noturno da Terra, com o sol escondido logo atrás dela: um anel de luz.
  contato: pose(atras(58, 8, 0), atras(0, 15, 0), 48, -0.16, 0.62, [0, -0.05, 1.25]),
  // Fim da página: a câmera desce até perto da Terra e o sol desponta bem no meio da borda, na faixa
  // aberta em cima do rodapé (o horizonte fica atrás do rodapé).
  fim: pose(atras(16.3, 20.8, 0), atras(16.3, 20.8, 0).addScaledVector(SOL, 30).addScaledVector(CIMA, -2.2), 48, 0, 0.25, [0, 0, 1])
};

function misturarPose(dest, a, b, t, arco = 0) {
  dest.pos.copy(a.pos).lerp(b.pos, t);
  dest.pos.y += Math.sin(Math.PI * t) * arco;
  dest.alvo.copy(a.alvo).lerp(b.alvo, t);
  dest.fov = a.fov + (b.fov - a.fov) * t;
  dest.dx = a.dx + (b.dx - a.dx) * t;
  dest.veu = a.veu + (b.veu - a.veu) * t;
  dest.cdx = a.cdx + (b.cdx - a.cdx) * t;
  dest.cdy = a.cdy + (b.cdy - a.cdy) * t;
  dest.crec = a.crec + (b.crec - a.crec) * t;
  return dest;
}
const novaPose = () => pose(V(0, 0, 0), V(0, 0, 0), 45, 0, 1);
function distanciaAoSegmento(p, a, b) {
  const ab = b.clone().sub(a);
  const t = limitar(p.clone().sub(a).dot(ab) / ab.lengthSq());
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

/* Gira a Terra para que um lugar (lat/lon do mapa) fique numa direção do mundo, com o norte
   apontando para a borda do planeta vista do banner. */
function quaternioPara(lat, lon, direcao) {
  const fi = THREE.MathUtils.degToRad(lon + 180);
  const la = THREE.MathUtils.degToRad(lat);
  const local = V(-Math.cos(fi) * Math.cos(la), Math.sin(la), Math.sin(fi) * Math.cos(la));
  const norteLocal = CIMA.clone().addScaledVector(local, -local.dot(CIMA)).normalize();
  const norteMundo = V(0, 0, -1).addScaledVector(direcao, -direcao.dot(V(0, 0, -1))).normalize();
  const mLocal = new THREE.Matrix4().makeBasis(local, norteLocal, new THREE.Vector3().crossVectors(local, norteLocal));
  const mMundo = new THREE.Matrix4().makeBasis(direcao, norteMundo, new THREE.Vector3().crossVectors(direcao, norteMundo));
  return new THREE.Quaternion().setFromRotationMatrix(mMundo.multiply(mLocal.transpose()));
}

export async function iniciarMundo({ canvas, veu, reduzMovimento, poster = false }) {
  const celular = window.matchMedia('(max-width: 767px)').matches || window.matchMedia('(pointer: coarse)').matches;
  const telaLarga = window.matchMedia('(min-width: 1024px)');

  /* ---------- Renderizador ----------
     Sem MSAA (numa tela cheia ele custa caro e travava a rolagem). A nitidez vem de desenhar acima da
     resolução da tela: no computador pelo menos 1,5x (até 2x se a placa der conta), no celular até
     1,75x. Um governador baixa a resolução se os quadros ficarem lentos e sobe quando sobra folga. */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const telaDpr = window.devicePixelRatio || 1;
  const dprMax = celular ? Math.min(telaDpr, 1.75) : Math.min(2, Math.max(1.5, telaDpr));
  // ?poster (scripts/poster.mjs): o primeiro quadro em resolução cheia, parado, para virar a imagem
  // que aparece antes do 3D chegar.
  let dpr = poster ? (celular ? 3 : 1.5) : (celular ? Math.min(dprMax, 1.5) : Math.min(dprMax, Math.max(1.5, telaDpr)));
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor('#010103', 1);
  // Neutral: segura o branco sem lavar as cores (o ACES deixava tudo acinzentado e escuro).
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  // Sombra só na plataforma: um mapa, atualizado apenas enquanto a cena dela está na tela.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  // Os mapas da NASA começam a baixar já (em paralelo com a montagem).
  const anisotropia = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sufixo = celular ? '-cel' : '';
  const carregador = new THREE.TextureLoader();
  const carregar = (nome, cor) => carregador.loadAsync('/img/espaco/' + nome + '.webp').then((t) => {
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropia;
    return t;
  });
  const mapas = Promise.all([
    carregar('terra-dia' + sufixo, true),
    carregar('terra-noite' + sufixo, false),
    carregar('lua-cor' + sufixo, true),
    carregar('lua-relevo', false),
    carregar('terra-noite-brasil' + sufixo, false),
    // Via Láctea + nebulosas: imagem pronta (scripts/nebulosa.mjs). Calculada aqui, o desenho levava 30 s
    // para compilar com Direct3D11 e congelava o navegador. Sem mipmaps: o céu calcula a coordenada com
    // atan e, na emenda da longitude, um mipmap pequeno riscaria uma linha.
    carregador.loadAsync('/img/espaco/nebulosa' + sufixo + '.webp').then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      return t;
    })
  ]);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 2000);
  const brilho = texturaBrilho();
  const reflexo = criarReflexo(renderer);
  await ceder();

  /* ---------- Luz ----------
     Sol forte e branco (com sombra perto da plataforma), um preenchimento fraco que vem do lado da
     câmera (como numa foto) e quase nada de luz ambiente: no espaço a sombra é escura. */
  const luzSol = new THREE.DirectionalLight('#fff3e6', 3.2);
  luzSol.castShadow = true;
  luzSol.shadow.mapSize.setScalar(celular ? 1024 : 2048);
  luzSol.shadow.camera.left = -7;
  luzSol.shadow.camera.right = 7;
  luzSol.shadow.camera.top = 7;
  luzSol.shadow.camera.bottom = -7;
  luzSol.shadow.camera.near = 1;
  luzSol.shadow.camera.far = 90;
  luzSol.shadow.bias = -0.0004;
  luzSol.shadow.normalBias = 0.025;
  luzSol.shadow.radius = 2.5;
  luzSol.target.position.copy(PLATAFORMA);
  const luzPreench = new THREE.DirectionalLight('#b4c4ff', 0.32);
  const ambiente = new THREE.HemisphereLight('#2a3352', '#05060a', 0.22);
  cena.add(luzSol, luzSol.target, luzPreench, luzPreench.target, ambiente);

  /* ---------- Peças ---------- */
  const [terraDia, terraNoite, luaCor, luaRelevo, noiteBrasil, nebulosa] = await mapas;
  const ceu = criarCeu({ nebulosa, celular });
  cena.add(ceu.grupo);
  await ceder();

  // Recorte de terra-noite-brasil*.webp: longitude -90 a -20, latitude -50 a 10 (Black Marble 2016, 3 km).
  const planeta = criarPlaneta({
    raio: PLANETA_RAIO, sol: SOL, dia: terraDia, noite: terraNoite, celular,
    noiteDetalhe: noiteBrasil, regiaoDetalhe: { lon: [-90, -20], lat: [-50, 10] }
  });
  planeta.grupo.quaternion.copy(quaternioPara(BRASIL.lat, BRASIL.lon, BRASIL_NO_BANNER));
  cena.add(planeta.grupo);
  const lua = criarLua({ raio: LUA_RAIO, sol: SOL, cor: luaCor, relevo: luaRelevo });
  lua.grupo.position.copy(LUA);
  // A face visível (centro do mapa) virada para a plataforma.
  lua.grupo.rotation.y = Math.atan2(RUMO.z, -RUMO.x);
  cena.add(lua.grupo);
  const sol = criarSol({ direcao: SOL, brilho, estrela: texturaEstrela() });
  cena.add(sol.grupo);
  await ceder();

  const satelite = criarSatelite({ reflexo, brilho });
  satelite.grupo.scale.setScalar(0.5);
  cena.add(satelite.grupo);

  /* ---------- O foguete (o símbolo extrudado), o motor e a carga ---------- */
  const simbolo = await geometriaSimbolo(FOGUETE_ALTURA, 120);
  const laca = comRelevo(new THREE.MeshPhysicalMaterial({
    color: '#14d8ff', metalness: 0.2, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2,
    envMap: reflexo, envMapIntensity: 0.4
  }), { freq: 7, forca: 0.0025, oitavas: 3, aspereza: 0.22, chave: 'laca' });
  const foguete = new THREE.Group();
  const corpo = new THREE.Mesh(simbolo.geo, laca);
  corpo.castShadow = true;
  corpo.receiveShadow = true;
  const motor = criarMotor({ reflexo, ySvg: simbolo.ySvg, cargaY: simbolo.carga.y });
  const chama = criarChama();
  chama.position.copy(simbolo.bocal);
  foguete.add(corpo, motor.grupo, chama);
  foguete.rotation.y = GIRO_FOGUETE;
  cena.add(foguete);
  const baseFoguete = PLATAFORMA.clone().add(V(0, 0.06, 0));
  const ENCAIXE = baseFoguete.clone().add(simbolo.carga);
  const APROXIMACAO = ENCAIXE.clone().addScaledVector(FRENTE, 1.7);

  const plataforma = criarPlataforma({ reflexo, brilho });
  plataforma.grupo.position.copy(PLATAFORMA);
  plataforma.grupo.rotation.y = GIRO_FOGUETE;
  cena.add(plataforma.grupo);
  // Holofotes de verdade, nas caixas do deque, apontados para o meio do foguete.
  const holofotes = plataforma.holofotes.map((h) => {
    const luz = new THREE.SpotLight('#ffe6c8', 0, 0, 0.62, 0.75, 1.6);
    luz.position.copy(h.posicao).applyAxisAngle(CIMA, GIRO_FOGUETE).add(PLATAFORMA);
    luz.target.position.copy(PLATAFORMA).add(V(0, 1.5, 0));
    cena.add(luz, luz.target);
    return luz;
  });
  const decol = criarDecolagem();
  cena.add(decol.grupo);
  await ceder();

  /* ---------- Trajetória, balizas e a sonda ---------- */
  const rota = criarRota({ pontos: [...BALIZAS, APROXIMACAO], brilho, reflexo, balizas: BALIZAS.length, ladoBaliza: DIREITA.clone().negate() });
  cena.add(rota.grupo);
  const sonda = criarSonda({ reflexo, brilho });
  cena.add(sonda.grupo);
  await ceder();

  // Rochas longe da trajetória, da plataforma e da câmera dos Resultados.
  const pontosRota = rota.curva.getSpacedPoints(300);
  const asteroides = criarAsteroides({
    total: celular ? 54 : 90,
    lua: LUA,
    raioAnel: 13,
    reflexo,
    desvio: (p) => {
      let d = Infinity;
      for (let i = 0; i < pontosRota.length; i += 3) d = Math.min(d, pontosRota[i].distanceTo(p) - 6);
      // Também longe da frente da plataforma (onde fica a câmera do lançamento).
      const frentePlataforma = PLATAFORMA.clone().addScaledVector(RUMO, -8);
      return Math.min(d, p.distanceTo(PLATAFORMA) - 12, p.distanceTo(frentePlataforma) - 11, p.distanceTo(POSES.resultados.pos) - 12,
        p.distanceTo(POSES.resultados2.pos) - 12, distanciaAoSegmento(p, POSES.resultados.pos, POSES.resultados2.pos) - 9);
    }
  });
  asteroides.grupo.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  cena.add(asteroides.grupo);
  await ceder();

  /* ---------- Cor da marca (lida do CSS: --marca, azul desde 27/11/2026) ----------
     Pinta o que é da Launch Dev (foguete, trajetória, luzes de sinalização) e, desde 27/11/2026, o brilho
     das nuvens do céu, bem mais fraco. */
  const marca = new THREE.Color();
  function pintar() {
    const estilo = getComputedStyle(document.documentElement);
    marca.set(estilo.getPropertyValue('--marca').trim() || '#14d8ff');
    laca.color.copy(marca);
    rota.pintar(marca);
    sonda.pintar(marca);
    satelite.pintar(marca);
    plataforma.pintar(marca);
    ceu.pintar(marca);
  }
  pintar();

  /* ---------- Estado do mundo a partir da rolagem ---------- */
  const P = novaPose();
  const A = novaPose();
  const B = novaPose();
  const tmp = V(0, 0, 0);
  const tan = V(0, 0, 0);
  const lado = V(0, 0, 0);
  const auxiliar = new THREE.Object3D();
  const qViagem = new THREE.Quaternion();
  const qEncaixe = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    V(Math.cos(GIRO_FOGUETE), 0, -Math.sin(GIRO_FOGUETE)),
    new THREE.Vector3().crossVectors(CIMA, V(Math.cos(GIRO_FOGUETE), 0, -Math.sin(GIRO_FOGUETE))),
    CIMA
  ));

  // Sonda na trajetória: u (0 a 1 na curva) a partir da parada (0 a 4; de 4 a 5 é a chegada ao foguete).
  function uDoPasso(passo) {
    if (passo >= 4) return rota.naCurva[4] + (1 - rota.naCurva[4]) * saida(faixa(passo - 4, 0, 0.55));
    const i = Math.floor(passo);
    const f = passo - i;
    const a = rota.naCurva[i];
    const b = rota.naCurva[i + 1];
    return a + (b - a) * lisoMais(f);
  }
  function poseRota(u, dest) {
    rota.curva.getPointAt(limitar(u, 0, 1), tmp);
    rota.curva.getTangentAt(limitar(u, 0.001, 0.999), tan);
    lado.crossVectors(tan, CIMA).normalize();
    // De lado (a sonda corre da esquerda para a direita, como a linha do tempo) e um pouco acima.
    dest.pos.copy(tmp).addScaledVector(tan, -2.2).addScaledVector(lado, 6.6).addScaledVector(CIMA, 2.3);
    dest.alvo.copy(tmp).addScaledVector(tan, 1.0).addScaledVector(CIMA, 0.15);
    dest.fov = 40;
    dest.dx = 0.2;
    dest.veu = 1;
    dest.cdx = 0; dest.cdy = 0.3; dest.crec = 1.2;
    return dest;
  }
  // Encaixe da carga: de frente para o foguete, perto, olhando o canal do meio.
  const POSE_ENCAIXE = pose(
    ENCAIXE.clone().addScaledVector(RUMO.clone().negate().applyAxisAngle(CIMA, -0.3), 7.2).addScaledVector(CIMA, 0.7),
    ENCAIXE.clone().addScaledVector(CIMA, -0.45), 38, 0.2, 1, [0, 0.28, 1.8]
  );

  // Decolagem: e vai de 5 (ignição) a 6 (fim do Quem somos); o foguete sai do chão em 5,3.
  const eDe = (s) => 5 + faixa(s, 0.42, 1);
  const subida = (e) => 34 * Math.pow(faixa(e, 5.3, 6), 2.3);
  function bocalEm(e, dest) {
    dest.copy(simbolo.bocal).applyAxisAngle(CIMA, GIRO_FOGUETE).add(baseFoguete);
    dest.y += subida(e);
    return dest;
  }
  const RE = RUMO.clone().negate();
  function poseLancamento(s, dest) {
    const e = eDe(s);
    const sobe = subida(e);
    // A câmera gira um pouco em volta, acompanha a subida (sem perder a plataforma) e recua.
    const segue = Math.min(sobe * 0.55, 13);
    const ang = -0.3 + 0.42 * liso(faixa(s, 0, 0.6));
    const raio = 8.4 - 1.0 * liso(faixa(s, 0, 0.45)) + segue * 0.95;
    tmp.copy(RE).applyAxisAngle(CIMA, ang);
    dest.pos.copy(PLATAFORMA).addScaledVector(tmp, raio).addScaledVector(CIMA, 1.35 + segue * 0.2);
    dest.alvo.copy(PLATAFORMA).addScaledVector(CIMA, 1.75 + segue);
    dest.fov = 40 + segue * 0.7;
    dest.dx = 0.2;
    dest.veu = 1;
    dest.cdx = 0; dest.cdy = 0.28; dest.crec = 1.7;
    return dest;
  }

  /* Viagens longas: a câmera passa por pontos de apoio numa curva suave (sem parar em cada um). A
     ida à Lua sobe atrás do rastro do foguete e vira para ela; a volta sai da Lua, se afasta e
     desce de frente para a Terra. */
  function criarViagem(poses) {
    return {
      poses,
      pos: new THREE.CatmullRomCurve3(poses.map((p) => p.pos), false, 'centripetal'),
      alvo: new THREE.CatmullRomCurve3(poses.map((p) => p.alvo), false, 'centripetal')
    };
  }
  function poseNaViagem(v, t, dest) {
    v.pos.getPoint(t, dest.pos);
    v.alvo.getPoint(t, dest.alvo);
    const n = v.poses.length - 1;
    const i = Math.min(n - 1, Math.floor(t * n));
    const f = t * n - i;
    const a = v.poses[i], b = v.poses[i + 1];
    dest.fov = a.fov + (b.fov - a.fov) * f;
    dest.dx = a.dx + (b.dx - a.dx) * f;
    dest.veu = a.veu + (b.veu - a.veu) * f;
    dest.cdx = a.cdx + (b.cdx - a.cdx) * f;
    dest.cdy = a.cdy + (b.cdy - a.cdy) * f;
    dest.crec = a.crec + (b.crec - a.crec) * f;
    return dest;
  }
  const fimLancamento = poseLancamento(1, novaPose());
  const RUMO_LUA = LUA.clone().sub(PLATAFORMA).normalize();
  const MEIO_LUA = pose(
    PLATAFORMA.clone().addScaledVector(RUMO_LUA, -16).addScaledVector(CIMA, 24).addScaledVector(DIREITA, -10),
    PLATAFORMA.clone().lerp(LUA, 0.6).addScaledVector(CIMA, 6), 46, 0.12, 1, [0, 0.25, 1.3]
  );
  const viagemLua = criarViagem([fimLancamento, MEIO_LUA, POSES.resultados]);
  const volta = criarViagem([POSES.resultados2, POSES.faq, POSES.contato]);

  // Trechos da página → pose. Cada trecho começa onde o anterior terminou.
  // 0 banner · 1 serviços · 2-3 Etapas (parada) · 4-5 Quem somos (parada) · 6 chegada à Lua (já dentro
  // da parada dos Resultados) · 7 fim dos Resultados · 8 Contato · 9 fim da página.
  function trechos() {
    const m = medidas();
    const meio = (id) => { const s = m.secoes[id]; return s ? s.topo + s.altura / 2 - m.vh / 2 : 0; };
    const fe = m.fixos.etapas || { inicio: 0, fim: 1 };
    const fs = m.fixos.sobre || { inicio: 0, fim: 1 };
    const fr = m.fixos.resultados || { inicio: fs.fim + m.vh, fim: fs.fim + 2 * m.vh };
    const contato = m.secoes.contato ? m.secoes.contato.topo - m.vh * 0.3 : m.max - m.vh;
    const k8 = Math.min(Math.max(contato, fr.fim + 1), m.max - 1);
    // O sol termina de nascer quando a faixa aberta do rodapé está na tela (no celular o rodapé é
    // mais alto que a tela; esperar o fim da página esconderia o nascer do sol atrás das colunas).
    const faixaRodape = m.secoes.rodape;
    const k9 = faixaRodape ? Math.min(m.max, Math.max(k8 + 1, faixaRodape.topo + faixaRodape.altura - m.vh * 0.62)) : m.max;
    return [0, meio('servicos'), fe.inicio, fe.fim, fs.inicio, fs.fim, fr.inicio + (fr.fim - fr.inicio) * CHEGADA_LUA, fr.fim, k8, k9];
  }
  let marcos = trechos();
  aoMedir(() => { marcos = trechos(); });

  // Momento da sonda: antes das Etapas (estacionada), durante (0 a 5) e depois (encaixada).
  function passoDaSonda(y) {
    if (y < marcos[2]) return 0;
    if (y > marcos[3]) return 5;
    return sondaNaRota(y);
  }

  function poseEm(y, dest) {
    const k = marcos;
    if (y <= k[1]) return misturarPose(dest, POSES.inicio, POSES.servicos, lisoMais(faixa(y, k[0], k[1])));
    if (y <= k[2]) return misturarPose(dest, POSES.servicos, poseRota(0, A), lisoMais(faixa(y, k[1], k[2])));
    if (y <= k[3]) {
      const passo = sondaNaRota(y);
      if (passo <= 4) return poseRota(uDoPasso(passo), dest);
      return misturarPose(dest, poseRota(uDoPasso(passo), A), POSE_ENCAIXE, lisoMais(faixa(passo - 4, 0.06, 0.62)));
    }
    if (y <= k[4]) return misturarPose(dest, POSE_ENCAIXE, poseLancamento(0, A), lisoMais(faixa(y, k[3], k[4])));
    if (y <= k[5]) return poseLancamento(decolagem(y), dest);
    if (y <= k[6]) return poseNaViagem(viagemLua, lisoMais(faixa(y, k[5], k[6])), dest);
    if (y <= k[7]) return misturarPose(dest, POSES.resultados, POSES.resultados2, liso(faixa(y, k[6], k[7])));
    if (y <= k[8]) return poseNaViagem(volta, lisoMais(faixa(y, k[7], k[8])), dest);
    return misturarPose(dest, POSES.contato, POSES.fim, liso(faixa(y, k[8], k[9])));
  }

  /* ---------- Tamanho, lente e resolução ---------- */
  let largura = 0, altura = 0;
  function redimensionar() {
    largura = window.innerWidth;
    altura = window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);

  // Mouse: a câmera desvia um pouco (só com mouse e sem movimento reduzido). O efeito entra aos
  // poucos nos primeiros segundos: a troca da imagem de espera pelo 3D não dá um tranco.
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, forca: 0 };
  if (!reduzMovimento && !poster && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / largura) * 2 - 1;
      mouse.y = (e.clientY / altura) * 2 - 1;
    }, { passive: true });
  }

  /* ---------- Laço ---------- */
  let ySuave = window.scrollY;
  let antes = performance.now();
  let tempo = 0;
  let ultimoVeu = -1;
  const quadros = [];
  let ultimoAjuste = 0;
  let rodando = true;
  const posCam = V(0, 0, 0);
  const alvoCam = V(0, 0, 0);
  // Satélite no alto, à direita do texto do banner (aparece também na imagem de espera).
  const satCentro = V(0.6, 24.5, 3.8);
  const dirLuz = V(0, 0, 0);
  const sondaPos = V(0, 0, 0);

  function atualizarMundo(y, dt) {
    if (!reduzMovimento) tempo += dt;
    const t = tempo;
    const k = marcos;
    poseEm(y, P);

    // Celular: recua um pouco, abre a lente e sobe o assunto (o texto fica embaixo).
    const largo = telaLarga.matches;
    const fov = largo ? P.fov : P.fov + 14;
    const dx = largo ? P.dx : P.cdx;
    const dy = largo ? 0 : P.cdy;
    posCam.copy(P.pos);
    alvoCam.copy(P.alvo);
    if (!largo && P.crec !== 1) posCam.sub(alvoCam).multiplyScalar(P.crec).add(alvoCam);
    mouse.forca = Math.min(1, mouse.forca + dt / 4);
    mouse.sx = amortecer(mouse.sx, mouse.x * liso(mouse.forca), 2, dt);
    mouse.sy = amortecer(mouse.sy, mouse.y * liso(mouse.forca), 2, dt);
    tmp.subVectors(alvoCam, posCam).normalize();
    lado.crossVectors(tmp, CIMA).normalize();
    posCam.addScaledVector(lado, mouse.sx * 0.3).addScaledVector(CIMA, -mouse.sy * 0.18);

    // Tremor da ignição (só com movimento normal).
    const s = decolagem(y);
    const e = eDe(s);
    const naPlataforma = y > k[4] - 10 && y < k[5] + 10 ? 1 : 0;
    const tremor = reduzMovimento ? 0 : Math.sin(Math.PI * faixa(e, 5.05, 5.65)) * naPlataforma;
    if (tremor > 0) {
      posCam.x += Math.sin(t * 47) * 0.045 * tremor;
      posCam.y += Math.sin(t * 59 + 1) * 0.035 * tremor;
    }

    camera.position.copy(posCam);
    camera.lookAt(alvoCam);
    camera.fov = fov;
    camera.setViewOffset(largura, altura, -dx * largura, dy * altura, largura, altura);
    camera.updateProjectionMatrix();
    if (veu && Math.abs(P.veu - ultimoVeu) > 0.01) {
      ultimoVeu = P.veu;
      veu.style.opacity = P.veu.toFixed(2);
    }

    // Luz: perto da plataforma o sol vem mais do alto (sombra no deque); o preenchimento vem da câmera.
    const passo = passoDaSonda(y);
    const perto = y < k[2] ? 0 : (y <= k[3] ? faixa(passo, 2.6, 4.2) : 1 - faixa(y, k[5], k[6]));
    dirLuz.copy(SOL).lerp(SOL_PLATAFORMA, perto).normalize();
    luzSol.position.copy(PLATAFORMA).addScaledVector(dirLuz, 40);
    luzPreench.position.copy(posCam).sub(alvoCam).normalize().add(V(0, 0.35, 0)).add(alvoCam);
    luzPreench.target.position.copy(alvoCam);
    renderer.shadowMap.needsUpdate = perto > 0.01;
    holofotes.forEach((h) => { h.intensity = 9 * perto; });

    // Céu, Terra e sol (o sol aparece no banner, escondido atrás da borda, e no contato).
    const solBanner = 1 - faixa(y, 0, k[1] * 0.7);
    const solFim = faixa(y, k[7], k[8]);
    sol.mostrar(Math.max(solBanner, solFim), Math.max(solBanner * 0.18, faixa(y, (k[8] + k[9]) / 2, k[9])));
    // Estrelas com o mesmo tamanho na tela em qualquer resolução de desenho (e na imagem de espera).
    ceu.atualizar(t, dpr);
    planeta.atualizar(t);
    planeta.superficie.rotation.y = t * 0.0012;

    // Satélite: passa devagar pela frente do banner.
    satelite.grupo.position.set(satCentro.x + Math.sin(t * 0.06) * 2.2, satCentro.y + Math.sin(t * 0.09) * 0.35, satCentro.z + Math.cos(t * 0.06) * 1.2);
    satelite.grupo.rotation.set(0.35 + Math.sin(t * 0.1) * 0.05, -0.9 + t * 0.02, 0.18);
    satelite.atualizar(t);
    // No celular a tela estreita cortaria o satélite na borda: ele fica só no computador.
    satelite.grupo.visible = y < k[2] && largo;

    // Foguete: parado até a ignição; depois sobe e, terminado o Quem somos, segue até sumir.
    const sobe = subida(e) + 160 * Math.pow(faixa(y, k[5], k[6]), 1.6);
    foguete.visible = y < k[6];
    foguete.position.copy(baseFoguete);
    foguete.position.y += sobe;
    const forca = e <= 5 ? 0 : (e < 5.3 ? 0.25 + faixa(e, 5, 5.3) * 0.6 : 0.95 + liso(faixa(e, 5.3, 5.5)) * 0.65);
    chama.atualizar(forca, t);
    motor.aquecer(Math.min(1, forca));
    plataforma.atualizar(t, {
      bracoFora: liso(faixa(s, 0.04, 0.26)),
      soltar: liso(faixa(s, 0.26, 0.4)),
      pronto: liso(faixa(s, 0.12, 0.38)),
      luzHolofote: perto
    });

    // A sonda: estacionada, viajando, chegando ao foguete, encaixada e subindo junto.
    const u = uDoPasso(passo);
    const chegada = passo > 4 ? passo - 4 : 0;
    rota.curva.getPointAt(u, tmp);
    rota.curva.getTangentAt(limitar(u, 0.001, 0.999), tan);
    auxiliar.position.copy(tmp);
    auxiliar.lookAt(tmp.x + tan.x, tmp.y + tan.y, tmp.z + tan.z);
    qViagem.copy(auxiliar.quaternion);
    sondaPos.copy(tmp).lerp(ENCAIXE, lisoMais(faixa(chegada, 0.7, 0.97)));
    sondaPos.y += sobe;
    sonda.grupo.position.copy(sondaPos);
    sonda.grupo.visible = y < k[6];
    sonda.grupo.quaternion.copy(qViagem).slerp(qEncaixe, liso(faixa(chegada, 0.32, 0.72)));
    const andando = passo < 4 ? Math.sin(Math.PI * (passo % 1)) : (1 - faixa(chegada, 0.3, 0.55)) * 0.8;
    sonda.atualizar(t, {
      empuxo: y < k[2] ? 0 : Math.max(0, andando),
      recolher: liso(faixa(chegada, 0.42, 0.72)),
      travada: faixa(chegada, 0.96, 1)
    });

    // Trajetória: aparece na partida e some enquanto a carga chega ao foguete (perto da câmera do
    // encaixe ela passaria como um feixe na frente da tela).
    const verRota = faixa(y, k[1], k[2]) * (1 - faixa(chegada, 0.12, 0.45));
    rota.grupo.visible = verRota > 0.01;
    rota.atualizar(t, u, passo, camera, verRota);

    // Asteroides: soltos ou em órbita da Lua, conforme a lista do antes e depois.
    asteroides.atualizar(t, viradas(y));

    const escalaPx = (altura * dpr / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    // Faíscas, clarão e luz ficam na altura do fim da subida: apagam quando o foguete segue viagem.
    const fogoBase = forca * (1 - faixa(y, k[5], k[5] + 260));
    decol.atualizar({
      e, t, s: 1.15, bocalEm, forca: fogoBase,
      faisca: e > 5.02 ? Math.min(1, fogoBase) : 0,
      sumir: faixa(y, k[5], k[6]) * 0.85,
      desloc: 0,
      escalaPx
    });
  }

  function governar(ms, agora) {
    quadros.push(ms);
    if (quadros.length > 50) quadros.shift();
    if (agora - ultimoAjuste < 1500 || quadros.length < 50) return;
    const media = quadros.reduce((a, b) => a + b, 0) / quadros.length;
    if (media > 24 && dpr > 0.75) {
      dpr = Math.max(0.75, dpr - 0.2);
      redimensionar();
      ultimoAjuste = agora;
      quadros.length = 0;
    } else if (media < 13 && dpr < dprMax) {
      dpr = Math.min(dprMax, dpr + 0.1);
      redimensionar();
      ultimoAjuste = agora;
      quadros.length = 0;
    }
  }

  function quadro(agora) {
    if (!rodando) return;
    const ms = agora - antes;
    const dt = Math.min(ms / 1000, 1 / 30);
    antes = agora;
    const y = window.scrollY;
    ySuave = reduzMovimento ? y : amortecer(ySuave, y, 6, dt);
    if (Math.abs(ySuave - y) < 0.3) ySuave = y;
    atualizarMundo(ySuave, dt);
    renderer.render(cena, camera);
    if (!poster) governar(ms, agora);
    requestAnimationFrame(quadro);
  }

  // Só no npm run dev: deixa a câmera e os marcos à vista para ajustar enquadramentos pelo console.
  if (import.meta.env.DEV) window.__mundo = { camera, marcos: () => marcos, P, sol: sol.grupo };

  // Compila tudo antes de mostrar (sem engasgo na primeira passagem por cada capítulo).
  atualizarMundo(ySuave, 0);
  renderer.shadowMap.needsUpdate = true;
  if (renderer.compileAsync) await renderer.compileAsync(cena, camera);
  renderer.render(cena, camera);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { rodando = false; return; }
    if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); }
  });
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    rodando = false;
    document.documentElement.classList.remove('tem-3d');
  });
  requestAnimationFrame(quadro);
}
