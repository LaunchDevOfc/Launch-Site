/* =====================================================================
   COMPORTAMENTO DO SITE DA LAUNCH DEV (refeito do zero em 20/11/2026)
   WhatsApp, cabeçalho, menu, links internos, serviços, Etapas (a rota com a sonda), viradas do
   antes e depois, a decolagem do Quem somos, FAQ, formulário e o mundo 3D
   (src/3d/mundo.js, carregado na primeira interação).
   ===================================================================== */
import { iniciarMedidas, aoMedir, medidas, sondaNaRota, etapaAtiva, viradas } from './rolagem.js';

(function () {
  'use strict';

  var SITE = window.SITE || {};
  var raiz = document.documentElement;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('[data-header]');

  // As medidas saem depois do primeiro desenho: o layout já está pronto e ler as posições fica barato.
  requestAnimationFrame(function () { setTimeout(iniciarMedidas, 0); });

  /* ---------- Links de WhatsApp ----------
     Todo elemento com data-whatsapp vira link para SITE.whatsapp.
     Sem número configurado, os botões ficam ocultos em vez de abrir um link quebrado. */
  var numeroWhatsApp = String(SITE.whatsapp || '').replace(/\D/g, '');
  document.querySelectorAll('[data-whatsapp]').forEach(function (link) {
    if (!numeroWhatsApp) {
      link.hidden = true;
      return;
    }
    var mensagem = link.getAttribute('data-whatsapp') || SITE.mensagemWhatsApp || '';
    link.href = 'https://wa.me/' + numeroWhatsApp + (mensagem ? '?text=' + encodeURIComponent(mensagem) : '');
    link.target = '_blank';
    link.rel = 'noopener';
  });

  /* ---------- Ano atual no rodapé ---------- */
  document.querySelectorAll('[data-ano]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Menu mobile ---------- */
  var botaoMenu = document.querySelector('[data-menu-botao]');
  var menu = document.getElementById('menu-mobile');

  function definirMenu(aberto) {
    if (!botaoMenu || !menu) return;
    botaoMenu.setAttribute('aria-expanded', String(aberto));
    botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    menu.hidden = !aberto;
    header.classList.toggle('menu-aberto', aberto);
  }

  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () {
      definirMenu(botaoMenu.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) definirMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && botaoMenu.getAttribute('aria-expanded') === 'true') {
        definirMenu(false);
        botaoMenu.focus();
      }
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (mq) {
      if (mq.matches) definirMenu(false);
    });
  }

  /* ---------- Rolagem até um ponto (nativa; desconta o cabeçalho fixo) ---------- */
  function rolarPara(y) {
    window.scrollTo({ top: y, behavior: reduzMovimento ? 'auto' : 'smooth' });
  }
  function rolarAte(alvo, depois) {
    var desconto = header ? header.offsetHeight : 0;
    rolarPara(alvo.getBoundingClientRect().top + window.scrollY - desconto);
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    if (depois) depois();
  }

  /* ---------- Formulário: assunto escolhido pelo botão que trouxe a pessoa ---------- */
  var selectAssunto = document.getElementById('contato-assunto');
  function escolherAssunto(id) {
    if (!selectAssunto || !id) return;
    if (!selectAssunto.querySelector('option[value="' + id + '"]')) return;
    selectAssunto.value = id;
    selectAssunto.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Links internos (#secao): rola descontando o cabeçalho fixo e move o foco para a seção.
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link || link.hidden) return;
    var id = link.getAttribute('href');
    var alvo = id.length > 1 && document.querySelector(id);
    if (!alvo) return;
    e.preventDefault();

    if (link.hasAttribute('data-assunto')) escolherAssunto(link.getAttribute('data-assunto'));

    // Quem vem de um CTA para o formulário cai direto no primeiro campo.
    var irParaCampo = id === '#contato' && link.hasAttribute('data-assunto');
    rolarAte(alvo, irParaCampo ? function () {
      var nome = document.getElementById('contato-nome');
      if (nome) nome.focus({ preventScroll: true });
    } : null);
    history.pushState(null, '', id);
  });

  /* ---------- Link do menu da seção visível ---------- */
  var linksNav = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  if ('IntersectionObserver' in window && linksNav.length) {
    var visiveis = {};
    var observadorNav = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) { visiveis[entrada.target.id] = entrada.isIntersecting; });
      linksNav.forEach(function (l) {
        if (visiveis[l.getAttribute('href').slice(1)]) l.setAttribute('aria-current', 'true');
        else l.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    linksNav.forEach(function (l) {
      var secao = document.querySelector(l.getAttribute('href'));
      if (secao) observadorNav.observe(secao);
    });
  }

  /* ---------- Serviços: índice + painel no computador, acordeão no celular (como no site no ar) ----------
     Um serviço aberto por vez. No computador sempre há um aberto; no celular dá para fechar todos.
     Painel aberto: data-aberto. Os fechados recebem "inert" (fora do teclado e do leitor de tela). */
  (function () {
    var lista = document.querySelector('[data-servicos]');
    if (!lista) return;
    var botoes = Array.prototype.slice.call(lista.querySelectorAll('.servico-botao[data-servico]'));
    var telaLarga = window.matchMedia('(min-width: 1024px)');
    var ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function selecionar(id) {
      botoes.forEach(function (botao) {
        var aberto = botao.getAttribute('data-servico') === id;
        botao.setAttribute('aria-expanded', String(aberto));
        var painel = document.getElementById(botao.getAttribute('aria-controls'));
        if (!painel) return;
        painel.toggleAttribute('data-aberto', aberto);
        painel.inert = !aberto;
      });
    }

    // Apresentação automática (computador, uma passada só): a barra do serviço aberto enche como um
    // progresso e, quando termina, abre o próximo. Pausa com o mouse na lista, com o foco nos serviços
    // ou com a seção fora da tela; para de vez quando a pessoa escolhe um serviço.
    var tour = { ativo: false, feito: false, pausas: {} };
    function pausar(motivo, pausado) {
      if (pausado) tour.pausas[motivo] = true;
      else delete tour.pausas[motivo];
      lista.classList.toggle('tour-pausado', Object.keys(tour.pausas).length > 0);
    }
    function parar() {
      tour.feito = true;
      if (!tour.ativo) return;
      tour.ativo = false;
      lista.classList.remove('em-tour', 'tour-pausado');
    }
    if (!reduzMovimento && ponteiroFino && 'IntersectionObserver' in window) {
      lista.addEventListener('animationend', function (e) {
        if (!tour.ativo || e.animationName !== 'servico-progresso') return;
        var proximo = botoes[botoes.indexOf(e.target) + 1];
        if (proximo) { selecionar(proximo.getAttribute('data-servico')); return; }
        parar();
        selecionar(botoes[0].getAttribute('data-servico'));
      });
      botoes.forEach(function (botao) {
        botao.addEventListener('pointerenter', function () { pausar('mouse', true); });
        botao.addEventListener('pointerleave', function () { pausar('mouse', false); });
      });
      lista.addEventListener('focusin', function () { pausar('foco', true); });
      lista.addEventListener('focusout', function (e) { if (!lista.contains(e.relatedTarget)) pausar('foco', false); });
      new IntersectionObserver(function (entradas) {
        var visivel = entradas[0].intersectionRatio >= 0.5;
        pausar('fora', !visivel);
        if (visivel && !tour.ativo && !tour.feito && telaLarga.matches) {
          tour.ativo = true;
          lista.classList.add('em-tour');
        }
      }, { threshold: [0, 0.5] }).observe(lista);
    }

    // Luz que segue o mouse sobre o painel: a posição vai para --luz-x/--luz-y.
    if (ponteiroFino) {
      lista.addEventListener('pointermove', function (e) {
        var painel = lista.querySelector('.servico-painel[data-aberto]');
        if (!painel) return;
        var caixa = painel.getBoundingClientRect();
        painel.style.setProperty('--luz-x', (e.clientX - caixa.left) + 'px');
        painel.style.setProperty('--luz-y', (e.clientY - caixa.top) + 'px');
      });
    }

    botoes.forEach(function (botao) {
      botao.addEventListener('click', function () {
        parar();
        var aberto = botao.getAttribute('aria-expanded') === 'true';
        if (telaLarga.matches) {
          if (!aberto) selecionar(botao.getAttribute('data-servico'));
          return;
        }
        selecionar(aberto ? null : botao.getAttribute('data-servico'));
        // Fechar um serviço acima pode puxar o tocado para fora da tela: traz ele de volta.
        if (!aberto && botao.getBoundingClientRect().top < 64) rolarAte(botao);
      });
    });

    // Links do rodapé com data-abrir-servico: abrem aquele serviço (a rolagem é feita pelo clique em #servicos).
    document.addEventListener('click', function (e) {
      var link = e.target.closest('[data-abrir-servico]');
      if (!link) return;
      parar();
      selecionar(link.getAttribute('data-abrir-servico'));
    });

    telaLarga.addEventListener('change', function (e) {
      if (!e.matches) parar();
      var algum = botoes.some(function (b) { return b.getAttribute('aria-expanded') === 'true'; });
      if (e.matches && !algum && botoes[0]) selecionar(botoes[0].getAttribute('data-servico'));
    });

    // Quando a seção se aproxima, as outras fotos baixam em segundo plano: trocar de serviço é instantâneo.
    var secao = document.getElementById('servicos');
    if (secao && 'IntersectionObserver' in window) {
      var preCarga = new IntersectionObserver(function (entradas) {
        if (!entradas[0].isIntersecting) return;
        preCarga.disconnect();
        secao.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
          // Mesma escolha de tamanho da página (srcset + sizes): no celular baixa a versão de 700 px.
          var copia = new Image();
          copia.decoding = 'async';
          if (img.srcset) { copia.sizes = img.sizes; copia.srcset = img.srcset; }
          copia.src = img.src;
        });
      }, { rootMargin: '300px' });
      preCarga.observe(secao);
    }
  })();

  /* ---------- Etapas: a rota ----------
     O palco fica parado e a rolagem leva a sonda de farol em farol. A linha do tempo é um arco de
     órbita (SVG desenhado no tamanho real da tela); o trecho percorrido acende, a sonda segue o arco
     apontando para a frente e cada ponto pulsa quando ela chega. Os pontos levam direto à etapa. */
  var etapas = (function () {
    var secao = document.querySelector('[data-etapas]');
    var rota = secao && secao.querySelector('[data-rota]');
    if (!secao || !rota) return null;
    rota.hidden = false;
    var artigos = Array.prototype.slice.call(secao.querySelectorAll('.etapa'));
    var pontos = Array.prototype.slice.call(rota.querySelectorAll('.rota-pontos li'));
    var base = rota.querySelector('[data-rota-base]');
    var feita = rota.querySelector('[data-rota-feita]');
    var sonda = rota.querySelector('[data-rota-sonda]');
    var comprimento = 1;
    var atual = -1;
    var ultimoPasso = -1;
    var pronto = false;

    function desenharArco() {
      var w = rota.clientWidth;
      var h = rota.clientHeight;
      pronto = true;
      var celular = w < 700;
      var margem = celular ? 28 : Math.max(60, (w - 1240) / 2 + 70);
      var y0 = celular ? h * 0.72 : h * 0.62;
      var alto = celular ? h * 0.08 : h * 0.02;
      // Um arco de órbita: sobe no meio e desce nas pontas (curva de Bézier cúbica).
      var d = 'M ' + margem + ' ' + y0 + ' C ' + (w * 0.33) + ' ' + alto + ' ' + (w * 0.67) + ' ' + alto + ' ' + (w - margem) + ' ' + y0;
      base.setAttribute('d', d);
      feita.setAttribute('d', d);
      comprimento = feita.getTotalLength();
      feita.style.strokeDasharray = comprimento + ' ' + comprimento;
      pontos.forEach(function (li, i) {
        var p = feita.getPointAtLength(comprimento * i / 5);
        li.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      });
      atualizar(window.scrollY, true);
    }

    function atualizar(y, forcar) {
      if (!pronto) return;
      var s = sondaNaRota(y);          // 0 a 5
      var i = etapaAtiva(y);
      var t = s / 5;
      feita.style.strokeDashoffset = (comprimento * (1 - t)).toFixed(1);
      var p = feita.getPointAtLength(comprimento * t);
      var q = feita.getPointAtLength(Math.min(comprimento, comprimento * t + 2));
      var r = feita.getPointAtLength(Math.max(0, comprimento * t - 2));
      var angulo = Math.atan2(q.y - r.y, q.x - r.x) * 180 / Math.PI;
      sonda.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) rotate(' + angulo.toFixed(1) + 'deg)';
      var passo = Math.floor(s + 0.02);
      pontos.forEach(function (li, k) {
        li.classList.toggle('feita', k < passo);
        li.classList.toggle('atual', k === i);
      });
      // Pulso só ao chegar num farol andando para a frente.
      if (passo > ultimoPasso && ultimoPasso >= 0 && !forcar && pontos[passo]) {
        var li = pontos[passo];
        li.classList.remove('chegou');
        void li.offsetWidth;
        li.classList.add('chegou');
      }
      ultimoPasso = passo;
      if (i !== atual) {
        atual = i;
        artigos.forEach(function (a, k) { a.toggleAttribute('data-ativa', k === i); });
      }
    }

    // Cada ponto leva ao momento em que a sonda chega naquele farol.
    rota.addEventListener('click', function (e) {
      var botao = e.target.closest('[data-ir-etapa]');
      if (!botao) return;
      var k = Number(botao.getAttribute('data-ir-etapa'));
      var f = medidas().fixos.etapas;
      if (!f) return;
      var alvo = f.inicio + (f.fim - f.inicio) * ((k + 0.08) / 5) / 1.1;
      rolarPara(Math.round(alvo));
    });

    aoMedir(desenharArco);
    return { atualizar: atualizar };
  })();

  /* ---------- Hoje x com a Launch Dev: as linhas viram uma a uma enquanto a seção está parada ---------- */
  var listaViradas = Array.prototype.slice.call(document.querySelectorAll('.viradas li'));
  function atualizarViradas(y) {
    var k = viradas(y) * listaViradas.length;
    listaViradas.forEach(function (li, i) { li.classList.toggle('virou', k > i + 0.15); });
  }

  /* ---------- Cabeçalho, WhatsApp fixo e o véu do texto ---------- */
  var whatsFixo = document.querySelector('.whats-fixo');
  var headerSolido = null;
  function atualizarTopo(y) {
    var solido = y > 24;
    if (header && solido !== headerSolido) {
      headerSolido = solido;
      header.classList.toggle('is-solid', solido);
    }
    if (whatsFixo) whatsFixo.classList.toggle('visivel', y > window.innerHeight * 0.7);
  }

  /* ---------- Um laço só para tudo que segue a rolagem ---------- */
  var pendente = false;
  function aoRolar() {
    var y = window.scrollY;
    atualizarTopo(y);
    if (etapas) etapas.atualizar(y);
    atualizarViradas(y);
  }
  window.addEventListener('scroll', function () {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; aoRolar(); });
  }, { passive: true });
  // A primeira atualização vem com as medidas (depois do primeiro desenho), não durante o carregamento.
  aoMedir(aoRolar);

  /* ---------- FAQ: abre e fecha com animação ----------
     Sem JS, os <details> já funcionam (name="faq" deixa uma aberta por vez). Com JS, a troca é
     feita aqui: a resposta abre deslizando enquanto a anterior fecha, e a lista reserva o espaço
     da maior resposta, para a seção não crescer nem empurrar o resto da página. */
  (function () {
    var lista = document.querySelector('[data-faq]');
    if (!lista) return;
    var itens = Array.prototype.slice.call(lista.querySelectorAll('.faq-item'));
    var duracao = reduzMovimento ? 0 : 420;
    var curva = 'cubic-bezier(0.33, 1, 0.68, 1)';
    var conteudo = function (item) { return item.querySelector('.faq-conteudo'); };
    // A exclusividade passa a ser daqui (com animação); o name nativo fecharia a outra de uma vez.
    itens.forEach(function (item) { item.removeAttribute('name'); });

    function fechar(item) {
      if (!duracao) { item.open = false; return; }
      var caixa = conteudo(item);
      item.classList.add('fechando');
      item.animacao = caixa.animate([{ height: caixa.offsetHeight + 'px' }, { height: '0px' }], { duration: duracao, easing: curva });
      item.animacao.onfinish = function () {
        item.open = false;
        item.classList.remove('fechando');
        item.animacao = null;
      };
    }
    function abrir(item) {
      item.open = true;
      if (!duracao) return;
      var caixa = conteudo(item);
      item.animacao = caixa.animate([{ height: '0px' }, { height: caixa.offsetHeight + 'px' }], { duration: duracao, easing: curva });
      item.animacao.onfinish = function () { item.animacao = null; };
      caixa.firstElementChild.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
        { duration: duracao + 100, delay: 60, easing: curva, fill: 'backwards' });
    }

    lista.addEventListener('click', function (e) {
      var resumo = e.target.closest('summary');
      if (!resumo || !lista.contains(resumo)) return;
      e.preventDefault();
      var item = resumo.parentElement;
      // Clicou de novo enquanto ela recolhia: desiste de fechar e ela fica aberta.
      if (item.classList.contains('fechando')) {
        item.animacao.cancel();
        item.classList.remove('fechando');
        item.animacao = null;
        return;
      }
      if (item.open) { fechar(item); return; }
      itens.forEach(function (outro) {
        if (outro !== item && outro.open && !outro.classList.contains('fechando')) fechar(outro);
      });
      abrir(item);
      // No celular, se a resposta de cima fechou, a pergunta sobe junto: volta com ela para a vista.
      setTimeout(function () {
        if (resumo.getBoundingClientRect().top < 72) rolarAte(resumo);
      }, duracao + 40);
    });

    // Altura reservada: a lista com tudo fechado + a maior resposta (medido sem pintar a tela).
    function reservar() {
      if (itens.some(function (item) { return item.animacao; })) return;
      lista.style.minHeight = '';
      var estavam = itens.map(function (item) { return item.open; });
      var maior = 0;
      itens.forEach(function (item) { item.open = true; maior = Math.max(maior, conteudo(item).offsetHeight); });
      itens.forEach(function (item) { item.open = false; });
      var fechada = lista.offsetHeight;
      itens.forEach(function (item, i) { item.open = estavam[i]; });
      lista.style.minHeight = (fechada + maior) + 'px';
    }
    // Abrir as nove respostas para medir custa um layout inteiro: só quando a seção se aproxima.
    var quandoLivre = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };
    var medido = false;
    if ('IntersectionObserver' in window) {
      var perto = new IntersectionObserver(function (entradas) {
        if (!entradas[0].isIntersecting) return;
        perto.disconnect();
        medido = true;
        quandoLivre(reservar);
      }, { rootMargin: '900px 0px' });
      perto.observe(lista);
    } else {
      medido = true;
      quandoLivre(reservar);
    }
    var espera = null;
    window.addEventListener('resize', function () {
      clearTimeout(espera);
      if (medido) espera = setTimeout(reservar, 150);
    });
  })();

  /* ---------- Botões: ignição ----------
     Com mouse: a luz segue o mouse (--mx/--my); o botão em si não se mexe. O símbolo do bocal
     decola ao entrar com o mouse, ao receber o foco pelo teclado e no clique; no clique o bocal
     também solta faíscas de escape. Tudo só com transform/opacity e só no botão que está em uso.
     Movimento reduzido: só a luz. Visual no style.css (BOTÕES). */
  var ponteiroBotoes = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function decolarBotao(botao) {
    if (reduzMovimento || !botao.querySelector('.botao-foguete')) return;
    // Em voo, não recomeça: voltar ao chão no meio da subida (ex.: clique logo depois do mouse
    // entrar) era o tranco que fazia o símbolo parecer travado.
    if (botao.classList.contains('decola')) return;
    botao.classList.add('decola');
  }

  function soltarFaiscas(botao) {
    var bocal = botao.querySelector('.botao-motor');
    if (reduzMovimento || !bocal) return;
    var r = bocal.getBoundingClientRect();
    // Dentro do cabeçalho fixo as faíscas ficam presas à tela; no resto, à página (rolam junto).
    var naTela = !!botao.closest('.topo');
    var camada = document.createElement('span');
    camada.className = 'faiscas' + (naTela ? ' na-tela' : '');
    camada.setAttribute('aria-hidden', 'true');
    camada.style.left = (r.left + r.width / 2 + (naTela ? 0 : window.scrollX)) + 'px';
    camada.style.top = (r.bottom - 4 + (naTela ? 0 : window.scrollY)) + 'px';
    for (var i = 0; i < 14; i++) {
      var f = document.createElement('i');
      // Em leque para baixo, como o escape de um motor (90° = para baixo na tela).
      var ang = (90 + (Math.random() - 0.5) * 120) * Math.PI / 180;
      var dist = 22 + Math.random() * 48;
      f.style.setProperty('--fx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      f.style.setProperty('--fy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      f.style.setProperty('--fa', (ang * 180 / Math.PI - 90).toFixed(0) + 'deg');
      f.style.animationDelay = Math.round(Math.random() * 70) + 'ms';
      camada.appendChild(f);
    }
    document.body.appendChild(camada);
    setTimeout(function () { camada.remove(); }, 900);
  }

  document.querySelectorAll('.botao').forEach(function (botao) {
    function pousou(e) {
      if (e.animationName === 'decolar') botao.classList.remove('decola');
    }
    botao.addEventListener('animationend', pousou);
    // Cancelada (ex.: enviando o formulário troca pela tremida): libera a próxima decolagem.
    botao.addEventListener('animationcancel', pousou);
    botao.addEventListener('click', function () {
      // O de enviar só decola quando a mensagem sai (no formulário, mais abaixo).
      if (botao.type === 'submit') return;
      decolarBotao(botao);
      soltarFaiscas(botao);
    });
    botao.addEventListener('focus', function () {
      if (botao.matches(':focus-visible')) decolarBotao(botao);
    });
    if (!ponteiroBotoes) return;
    var quadro = 0;
    var ultimo = null;
    function mover() {
      quadro = 0;
      var r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (ultimo.clientX - r.left).toFixed(1) + 'px');
      botao.style.setProperty('--my', (ultimo.clientY - r.top).toFixed(1) + 'px');
    }
    botao.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      decolarBotao(botao);
    });
    botao.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      ultimo = e;
      if (!quadro) quadro = requestAnimationFrame(mover);
    });
    botao.addEventListener('pointerleave', function () {
      if (quadro) cancelAnimationFrame(quadro);
      quadro = 0;
    });
  });

  /* ---------- Formulário de contato ----------
     Dois jeitos de enviar, um botão para cada (data-canal):
     - WhatsApp: monta a mensagem com o que a pessoa escreveu e abre a conversa (wa.me). Nada passa pelo site:
       a pessoa confere o texto e toca em enviar no próprio WhatsApp.
     - E-mail: envia para a função /api/contato (netlify/functions/contato.mjs), que confere as regras de
       segurança no servidor e repassa ao Netlify Forms (chega no e-mail da equipe).
     Obrigatórios: nome e mensagem; o e-mail só no envio por e-mail (27/11/2026: antes eram 6 campos).
     Mudou um campo? Mude também na função e em scripts/molde-formulario.js. */
  (function () {
    var form = document.querySelector('[data-form-contato]');
    if (!form) return;
    var tocados = {};
    // Vira 'email' na primeira tentativa de enviar por e-mail: a partir daí o e-mail vazio aparece como erro.
    var canalTentado = '';
    var botaoWhats = form.querySelector('[data-canal="whatsapp"]');
    var botaoEmail = form.querySelector('[data-canal="email"]');
    var textoEmail = form.querySelector('[data-enviar-texto]');
    var status = form.querySelector('[data-status]');
    var mensagem = form.elements.message;
    var email = form.elements.email;
    var contador = form.querySelector('[data-contador]');
    var emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var conferidos = ['name', 'message', 'email'];

    // Sem número de WhatsApp configurado, sobra só o envio por e-mail.
    if (!numeroWhatsApp) botaoWhats.hidden = true;

    function valor(nome) { return form.elements[nome].value.trim(); }

    function validar() {
      var erros = {};
      if (!valor('name')) erros.name = 'Informe seu nome.';
      if (!valor('message')) erros.message = 'Conte brevemente o que você precisa.';
      else if (valor('message').length < 10) erros.message = 'Escreva pelo menos 10 caracteres.';
      if (valor('email') && !emailValido.test(valor('email'))) erros.email = 'Informe um e-mail válido.';
      else if (!valor('email') && canalTentado === 'email') erros.email = 'Informe seu e-mail para receber a resposta.';
      return erros;
    }

    // O que precisa estar certo para cada botão: o WhatsApp não usa o e-mail.
    function camposDo(canal) {
      return canal === 'email' ? ['name', 'message', 'email'] : ['name', 'message'];
    }

    // Texto da opção escolhida ("Landing Pages"), não o value interno ("landing-pages").
    function textoEscolhido(select) {
      return select.value ? select.options[select.selectedIndex].text : '';
    }

    // A mensagem que já aparece escrita no WhatsApp.
    function textoDoWhatsApp() {
      var linhas = ['Olá, equipe Launch Dev! Meu nome é ' + valor('name') + '.'];
      if (valor('company')) linhas.push('Empresa: ' + valor('company'));
      if (form.elements.subject.value) linhas.push('Assunto: ' + textoEscolhido(form.elements.subject));
      linhas.push('', valor('message'));
      return linhas.join('\n');
    }

    // Mesmos nomes do envio do site React. Telefone e tamanho da equipe saíram do formulário em
    // 27/11/2026: a função aceita os dois vazios.
    function dadosDoEnvio() {
      var campo = function (nome) { return form.elements[nome].value; };
      return new URLSearchParams({
        name: campo('name'),
        email: campo('email'),
        company: campo('company'),
        subjectId: campo('subject'),
        subject: textoEscolhido(form.elements.subject),
        message: campo('message'),
        'bot-field': campo('bot-field')
      });
    }

    function mostrarErros(erros) {
      conferidos.forEach(function (nome) {
        var el = form.elements[nome];
        var aviso = document.getElementById(el.getAttribute('aria-describedby'));
        var erro = tocados[nome] && erros[nome];
        el.setAttribute('aria-invalid', erro ? 'true' : 'false');
        if (aviso) {
          aviso.textContent = erro || '';
          aviso.hidden = !erro;
        }
      });
    }

    function definirStatus(tipo, texto) {
      status.textContent = texto || '';
      status.className = 'status' + (tipo === 'sucesso' ? ' sucesso' : tipo === 'erro' ? ' erro' : '');
    }

    form.addEventListener('focusout', function (e) {
      if (conferidos.indexOf(e.target.name) === -1) return;
      tocados[e.target.name] = true;
      mostrarErros(validar());
    });
    form.addEventListener('input', function (e) {
      if (e.target === mensagem) contador.textContent = mensagem.value.length + ' / 3000';
      if (tocados[e.target.name]) mostrarErros(validar());
      if (status.textContent) definirStatus('', '');
    });
    // Enter nos outros campos usa o primeiro botão (WhatsApp); no campo de e-mail, envia por e-mail.
    email.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (form.requestSubmit) form.requestSubmit(botaoEmail);
      else botaoEmail.click();
    });

    function abrirWhatsApp() {
      var url = 'https://wa.me/' + numeroWhatsApp + '?text=' + encodeURIComponent(textoDoWhatsApp());
      var aba = window.open(url, '_blank');
      if (aba) aba.opener = null;
      else window.location.href = url; // o navegador barrou a aba nova: abre na mesma
      definirStatus('sucesso', 'Abrimos o WhatsApp com a sua mensagem escrita. Falta só tocar em enviar por lá.');
      decolarBotao(botaoWhats);
      soltarFaiscas(botaoWhats);
    }

    function enviarPorEmail() {
      var sucesso = false;
      botaoEmail.disabled = true;
      textoEmail.textContent = 'Enviando...';
      form.setAttribute('aria-busy', 'true');

      fetch('/api/contato', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: dadosDoEnvio().toString() })
        .then(function (resposta) {
          if (resposta.status === 429) throw new Error('aguarde');
          if (!resposta.ok) throw new Error('Falha no envio');
          form.reset();
          tocados = {};
          canalTentado = '';
          mostrarErros({});
          contador.textContent = '0 / 3000';
          definirStatus('sucesso', 'Mensagem enviada. Vamos responder no e-mail que você deixou.');
          sucesso = true;
        })
        .catch(function (erro) {
          if (erro.message === 'aguarde') {
            definirStatus('erro', 'Recebemos sua mensagem há pouco. Aguarde alguns minutos para enviar outra.');
            return;
          }
          if (import.meta.env.DEV) console.info('No npm run dev o envio por e-mail não funciona: a função /api/contato só roda no site publicado no Netlify.');
          definirStatus('erro', 'Não foi possível enviar agora. Tente de novo ou use o botão do WhatsApp.');
        })
        .then(function () {
          botaoEmail.disabled = false;
          textoEmail.textContent = 'Enviar por e-mail';
          form.removeAttribute('aria-busy');
        });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var botao = e.submitter && e.submitter.getAttribute('data-canal') ? e.submitter : (numeroWhatsApp ? botaoWhats : botaoEmail);
      var canal = botao.getAttribute('data-canal');
      if (canal === 'email') canalTentado = 'email';
      var campos = camposDo(canal);
      campos.forEach(function (n) { tocados[n] = true; });
      var erros = validar();
      mostrarErros(erros);
      var primeiro = campos.filter(function (n) { return erros[n]; })[0];
      if (primeiro) {
        definirStatus('', ''); // o aviso do envio anterior não vale para este
        form.elements[primeiro].focus();
        return;
      }
      if (canal === 'email') enviarPorEmail();
      else abrirWhatsApp();
    });
  })();

  /* ---------- O espaço em 3D (Three.js) ----------
     Começa quando a pessoa interage (mouse, toque, rolagem, teclado) ou 6 s depois de carregar,
     o que vier primeiro: o texto e os botões chegam antes e a página não trava. Sem WebGL, fica o
     céu em CSS. ?sem3d na URL abre a página sem o 3D (para comparar). */
  (function () {
    var canvas = document.querySelector('[data-mundo]');
    if (!canvas) return;
    if (!window.WebGLRenderingContext || /[?&]sem3d\b/.test(location.search)) return;
    // ?poster: só o 3D, parado no primeiro quadro (scripts/poster.mjs gera as imagens de espera).
    var poster = /[?&]poster\b/.test(location.search);
    if (poster) raiz.classList.add('modo-poster');
    var eventos = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll'];
    var disparado = false;
    var quandoLivre = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };
    function disparar() {
      if (disparado) return;
      disparado = true;
      eventos.forEach(function (ev) { window.removeEventListener(ev, disparar); });
      quandoLivre(function () {
        // Criar um contexto WebGL de teste custa caro (0,6 s num celular lento): só agora, na hora do 3D.
        var temWebGL = false;
        try { var teste = document.createElement('canvas'); temWebGL = !!(teste.getContext('webgl2') || teste.getContext('webgl')); } catch (e) {}
        if (!temWebGL) return;
        import('./3d/mundo.js')
          .then(function (m) {
            return m.iniciarMundo({
              canvas: canvas,
              veu: poster ? null : document.querySelector('[data-veu]'),
              reduzMovimento: reduzMovimento || poster,
              poster: poster
            });
          })
          .then(function () { raiz.classList.add('tem-3d'); })
          .catch(function (erro) { console.warn('3D não iniciado:', erro); });
      }, { timeout: 800 });
    }
    eventos.forEach(function (ev) { window.addEventListener(ev, disparar, { passive: true }); });
    function contar() { setTimeout(disparar, /[?&](ja3d|poster)\b/.test(location.search) ? 0 : 6000); }
    if (document.readyState === 'complete') contar();
    else window.addEventListener('load', contar);
  })();

})();
