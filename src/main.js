/* =====================================================================
   COMPORTAMENTO DA LANDING PAGE DA LAUNCH
   Base do landing-kit (WhatsApp, cabeçalho, menu, Lenis, GSAP) + peças da Launch:
   banner com partículas e símbolo 3D, abas de serviço, processo com setas e diálogo,
   comparador antes/depois e formulário de contato.
   Bibliotecas instaladas pelo npm; o Vite junta tudo no build.
   ===================================================================== */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './icons.js';

gsap.registerPlugin(ScrollTrigger);

(function () {
  'use strict';

  var SITE = window.SITE || {};
  var raiz = document.documentElement;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var comAnimacao = !reduzMovimento;
  var header = document.querySelector('[data-header]');
  var lenis = null;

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

  /* ---------- Menu social flutuante (gooey) ----------
     WhatsApp usa SITE.whatsapp (+ mensagem); Instagram e LinkedIn, SITE.instagram e SITE.linkedin.
     Sem link configurado, a ação fica apagada com "link pendente" em vez de levar a lugar nenhum. */
  (function () {
    var raizMenu = document.querySelector('[data-social-gooey]');
    if (!raizMenu) return;
    var botao = raizMenu.querySelector('[data-social-toggle]');
    var nav = raizMenu.querySelector('.social-gooey-actions');
    var acoes = Array.prototype.slice.call(raizMenu.querySelectorAll('[data-social]'));
    var urls = {
      whatsapp: numeroWhatsApp ? 'https://wa.me/' + numeroWhatsApp + (SITE.mensagemWhatsApp ? '?text=' + encodeURIComponent(SITE.mensagemWhatsApp) : '') : '',
      instagram: SITE.instagram || '',
      linkedin: SITE.linkedin || ''
    };

    function definir(aberto) {
      raizMenu.classList.toggle('is-open', aberto);
      botao.setAttribute('aria-expanded', String(aberto));
      botao.setAttribute('aria-label', aberto ? 'Fechar menu de redes sociais' : 'Abrir menu de redes sociais');
      nav.setAttribute('aria-hidden', String(!aberto));
      acoes.forEach(function (acao) { acao.tabIndex = aberto ? 0 : -1; });
    }

    acoes.forEach(function (acao) {
      var url = urls[acao.getAttribute('data-social')];
      var rotulo = acao.getAttribute('data-rotulo');
      if (url) {
        acao.href = url;
        acao.target = '_blank';
        acao.rel = 'noopener noreferrer';
        acao.addEventListener('click', function () { definir(false); });
      } else {
        acao.removeAttribute('href');
        acao.setAttribute('role', 'link');
        acao.setAttribute('aria-disabled', 'true');
        acao.setAttribute('aria-label', acao.getAttribute('aria-label') + ' (link ainda não configurado)');
        acao.setAttribute('data-tooltip', rotulo + ' — link pendente');
        acao.classList.add('is-unconfigured');
        acao.addEventListener('click', function (e) { e.preventDefault(); });
      }
    });

    botao.addEventListener('click', function () { definir(!raizMenu.classList.contains('is-open')); });
    document.addEventListener('pointerdown', function (e) {
      if (raizMenu.classList.contains('is-open') && !raizMenu.contains(e.target)) definir(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !raizMenu.classList.contains('is-open')) return;
      definir(false);
      botao.focus();
    });
  })();

  /* ---------- Sino do cabeçalho: convite para conversar ----------
     Abrir uma vez para o sino de balançar; fechar pelo × ou clicando fora tira o selo "1". */
  (function () {
    var sino = document.querySelector('[data-sino]');
    var convite = document.querySelector('[data-convite]');
    if (!sino || !convite || typeof convite.showModal !== 'function') return;
    var contador = sino.querySelector('[data-sino-contador]');

    function dispensar() {
      if (contador) contador.hidden = true;
      if (convite.open) convite.close();
    }

    sino.addEventListener('click', function () {
      sino.classList.add('is-lido');
      sino.setAttribute('aria-label', 'Abrir convite para conversar sobre seu projeto');
      convite.showModal();
      if (lenis) lenis.stop();
    });
    convite.addEventListener('close', function () { if (lenis) lenis.start(); });
    convite.querySelector('[data-fechar-convite]').addEventListener('click', dispensar);
    convite.querySelector('[data-convite-acao]').addEventListener('click', function () { if (contador) contador.hidden = true; });
    convite.addEventListener('click', function (e) { if (e.target === convite) dispensar(); });
  })();

  /* ---------- Ano atual no rodapé ---------- */
  document.querySelectorAll('[data-ano]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Cabeçalho sólido depois de rolar ---------- */
  var headerSolido = null;
  function atualizarHeader() {
    var solido = window.scrollY > 24;
    if (header && solido !== headerSolido) {
      headerSolido = solido;
      header.classList.toggle('is-solid', solido);
    }
  }
  atualizarHeader();
  window.addEventListener('scroll', atualizarHeader, { passive: true });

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

  /* ---------- Rolagem suave (Lenis) ---------- */
  if (!reduzMovimento) {
    lenis = new Lenis({ duration: 1.1, autoRaf: false });
    lenis.on('scroll', function () { ScrollTrigger.update(); });
    gsap.ticker.add(function (tempo) { lenis.raf(tempo * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function rolarAte(alvo, depois) {
    var foco = function () {
      if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
      alvo.focus({ preventScroll: true });
      if (depois) depois();
    };
    if (lenis) {
      lenis.scrollTo(alvo, { onComplete: foco });
    } else {
      alvo.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth' });
      foco();
    }
  }

  /* ---------- Formulário: assunto escolhido pelo botão que trouxe a pessoa ---------- */
  var selectAssunto = document.getElementById('contato-assunto');
  function escolherAssunto(id) {
    if (!selectAssunto || !id) return;
    if (!selectAssunto.querySelector('option[value="' + id + '"]')) return;
    selectAssunto.value = id;
    selectAssunto.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ---------- Serviços: índice + painel no desktop, acordeão no celular ----------
     Um serviço aberto por vez. No desktop sempre há um aberto; no celular dá para fechar todos.
     Painel aberto: data-aberto. Os fechados recebem "inert" (fora do teclado e do leitor de tela). */
  var listaServicos = document.querySelector('[data-servicos]');
  var botoesServico = Array.prototype.slice.call(document.querySelectorAll('.servico-botao[data-servico]'));
  var telaLarga = window.matchMedia('(min-width: 64rem)');

  function selecionarServico(id) {
    botoesServico.forEach(function (botao) {
      var aberto = botao.getAttribute('data-servico') === id;
      botao.setAttribute('aria-expanded', String(aberto));
      var painel = document.getElementById(botao.getAttribute('aria-controls'));
      if (!painel) return;
      painel.toggleAttribute('data-aberto', aberto);
      painel.inert = !aberto;
    });
  }

  // Apresentação automática (desktop, uma passada só): a barra vermelha do serviço aberto enche
  // como um progresso (animação "servico-progresso" no style.css) e, quando termina, abre o próximo.
  // Pausa com o mouse sobre a lista, com o foco nos serviços ou com a seção fora da tela.
  // Para de vez quando a pessoa escolhe um serviço. Não roda com movimento reduzido.
  var tour = { ativo: false, feito: false, pausas: {} };

  function pausarTour(motivo, pausado) {
    if (pausado) tour.pausas[motivo] = true;
    else delete tour.pausas[motivo];
    listaServicos.classList.toggle('tour-pausado', Object.keys(tour.pausas).length > 0);
  }

  function pararTour() {
    tour.feito = true;
    if (!tour.ativo) return;
    tour.ativo = false;
    listaServicos.classList.remove('em-tour', 'tour-pausado');
  }

  if (listaServicos && !reduzMovimento && ponteiroFino && 'IntersectionObserver' in window) {
    listaServicos.addEventListener('animationend', function (e) {
      if (!tour.ativo || e.animationName !== 'servico-progresso') return;
      var proximo = botoesServico[botoesServico.indexOf(e.target) + 1];
      if (proximo) {
        selecionarServico(proximo.getAttribute('data-servico'));
        return;
      }
      pararTour();
      selecionarServico(botoesServico[0].getAttribute('data-servico'));
    });
    botoesServico.forEach(function (botao) {
      botao.addEventListener('pointerenter', function () { pausarTour('mouse', true); });
      botao.addEventListener('pointerleave', function () { pausarTour('mouse', false); });
    });
    listaServicos.addEventListener('focusin', function () { pausarTour('foco', true); });
    listaServicos.addEventListener('focusout', function (e) {
      if (!listaServicos.contains(e.relatedTarget)) pausarTour('foco', false);
    });
    new IntersectionObserver(function (entradas) {
      var visivel = entradas[0].intersectionRatio >= 0.5;
      pausarTour('fora', !visivel);
      if (visivel && !tour.ativo && !tour.feito && telaLarga.matches) {
        tour.ativo = true;
        listaServicos.classList.add('em-tour');
      }
    }, { threshold: [0, 0.5] }).observe(listaServicos);
  }

  // Luz que segue o mouse sobre o painel (desktop): a posição vai para --luz-x/--luz-y.
  if (listaServicos && ponteiroFino) {
    listaServicos.addEventListener('pointermove', function (e) {
      var painel = listaServicos.querySelector('.servico-painel[data-aberto]');
      if (!painel) return;
      var caixa = painel.getBoundingClientRect();
      listaServicos.style.setProperty('--luz-x', (e.clientX - caixa.left) + 'px');
      listaServicos.style.setProperty('--luz-y', (e.clientY - caixa.top) + 'px');
    });
  }

  botoesServico.forEach(function (botao) {
    botao.addEventListener('click', function () {
      pararTour();
      var aberto = botao.getAttribute('aria-expanded') === 'true';
      if (telaLarga.matches) {
        if (!aberto) selecionarServico(botao.getAttribute('data-servico'));
        return;
      }
      selecionarServico(aberto ? null : botao.getAttribute('data-servico'));
      // Fechar um serviço acima pode puxar o tocado para fora da tela: traz ele de volta.
      if (!aberto && botao.getBoundingClientRect().top < 64) rolarAte(botao);
    });
  });

  telaLarga.addEventListener('change', function (e) {
    if (!e.matches && listaServicos) pararTour();
    // Voltou para a tela larga com tudo fechado (no acordeão): abre o primeiro, o painel nunca fica vazio.
    var algumAberto = botoesServico.some(function (botao) { return botao.getAttribute('aria-expanded') === 'true'; });
    if (e.matches && !algumAberto && botoesServico[0]) selecionarServico(botoesServico[0].getAttribute('data-servico'));
  });

  // Quando a seção se aproxima, as outras imagens baixam em segundo plano: trocar de aba é instantâneo.
  var secaoServicos = document.getElementById('servicos');
  if (secaoServicos && 'IntersectionObserver' in window) {
    var preCarga = new IntersectionObserver(function (entradas) {
      if (!entradas[0].isIntersecting) return;
      preCarga.disconnect();
      secaoServicos.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
        var copia = new Image();
        copia.decoding = 'async';
        copia.src = img.currentSrc || img.src;
      });
    }, { rootMargin: '300px' });
    preCarga.observe(secaoServicos);
  }

  // Links internos (#secao): rola descontando o cabeçalho fixo e move o foco para a seção.
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link || link.hidden) return;
    var id = link.getAttribute('href');
    var alvo = id.length > 1 && document.querySelector(id);
    if (!alvo) return;
    e.preventDefault();

    var dialogoAberto = link.closest('dialog');
    if (dialogoAberto && dialogoAberto.open) {
      dialogoAberto.close();
      // O evento "close" chega depois: religa a rolagem já, senão o scrollTo abaixo é ignorado.
      if (lenis) lenis.start();
    }
    if (link.hasAttribute('data-assunto')) escolherAssunto(link.getAttribute('data-assunto'));
    if (link.hasAttribute('data-ir-servico')) {
      if (listaServicos) pararTour();
      selecionarServico(link.getAttribute('data-ir-servico'));
    }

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
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) { visiveis[entrada.target.id] = entrada.isIntersecting; });
      linksNav.forEach(function (l) {
        if (visiveis[l.getAttribute('href').slice(1)]) l.setAttribute('aria-current', 'true');
        else l.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    linksNav.forEach(function (l) {
      var secao = document.querySelector(l.getAttribute('href'));
      if (secao) observador.observe(secao);
    });
  }

  /* ---------- Símbolo 3D do hero segue o cursor ----------
     Escreve transform/opacity direto nos elementos que mudam (sem variáveis CSS
     herdadas): o navegador não recalcula as 15 camadas a cada movimento. */
  (function () {
    var palco = document.querySelector('[data-hero-palco]');
    var cena = document.querySelector('[data-hero-cena]');
    if (!palco || !cena || reduzMovimento || !ponteiroFino) return;
    var halo = palco.querySelector('[data-hero-halo]');
    var aneis = palco.querySelector('[data-hero-aneis]');
    var feixes = palco.querySelector('[data-hero-feixes]');
    var bloom = palco.querySelector('[data-hero-bloom]');
    var desejado = { x: 0, y: 0, a: 0 };
    var atual = { x: 0, y: 0, a: 0 };
    var quadro = 0;
    var caixa = null;

    function desenhar() {
      var mexendo = false;
      ['x', 'y', 'a'].forEach(function (k) {
        atual[k] += (desejado[k] - atual[k]) * 0.11;
        if (Math.abs(desejado[k] - atual[k]) > 0.002) mexendo = true;
        else atual[k] = desejado[k];
      });
      var x = atual.x, y = atual.y, a = atual.a;
      halo.style.transform = 'translate(calc(-50% + ' + x * 18 + 'px), calc(-50% + ' + y * 13 + 'px))';
      halo.style.opacity = Math.min(1, 0.76 + a * 0.22);
      aneis.style.transform = 'translate(calc(-50% - ' + x * 9 + 'px), calc(-50% - ' + y * 7 + 'px))';
      aneis.style.opacity = Math.min(1, 0.8 + a * 0.4);
      feixes.style.transform = 'translate(calc(-50% + ' + x * 11 + 'px), calc(-50% + ' + y * 8 + 'px))';
      feixes.style.opacity = Math.min(1, 0.75 + a * 0.4);
      bloom.style.opacity = Math.min(1, 0.43 + a * 0.2);
      cena.style.transform = 'rotateX(' + (46 - y * 9) + 'deg) rotateY(' + (16 + x * 14) + 'deg) rotateZ(-12deg) scale(' + (1 + a * 0.04) + ')';
      quadro = mexendo ? requestAnimationFrame(desenhar) : 0;
    }
    function animar() { if (!quadro) quadro = requestAnimationFrame(desenhar); }

    palco.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      caixa = caixa || palco.getBoundingClientRect();
      desejado.x = Math.max(-1, Math.min(1, ((e.clientX - caixa.left) / caixa.width) * 2 - 1));
      desejado.y = Math.max(-1, Math.min(1, ((e.clientY - caixa.top) / caixa.height) * 2 - 1));
      desejado.a = 1;
      animar();
    });
    palco.addEventListener('pointerleave', function () {
      desejado.x = desejado.y = desejado.a = 0;
      animar();
    });
    // A caixa do palco só muda com rolagem ou redimensionamento.
    window.addEventListener('scroll', function () { caixa = null; }, { passive: true });
    window.addEventListener('resize', function () { caixa = null; });
  })();

  /* ---------- Processo: setas entre os cards ---------- */
  var fluxo = document.querySelector('[data-processo]');
  var ligacoes = document.querySelector('[data-processo-ligacoes]');
  // Quantas setas já podem aparecer. Com animação começa em 0 e a sequência libera uma por vez;
  // qualquer redesenho (fontes carregando, resize) respeita esse número.
  var setasLiberadas = comAnimacao ? 0 : Infinity;

  function desenharLigacoes() {
    if (!fluxo || !ligacoes) return;
    var cards = Array.prototype.slice.call(fluxo.querySelectorAll('.processo-card'));
    ligacoes.setAttribute('viewBox', '0 0 ' + fluxo.offsetWidth + ' ' + fluxo.offsetHeight);
    // offsetLeft/offsetTop ignoram o transform da animação de entrada: a geometria fica estável.
    var caixa = function (c) {
      return { l: c.offsetLeft, t: c.offsetTop, r: c.offsetLeft + c.offsetWidth, b: c.offsetTop + c.offsetHeight, w: c.offsetWidth, h: c.offsetHeight };
    };
    var caminhos = [];
    for (var i = 0; i < cards.length - 1; i++) {
      var de = caixa(cards[i]);
      var para = caixa(cards[i + 1]);
      var dx = de.l + de.w / 2, dy = de.t + de.h / 2;
      var px = para.l + para.w / 2, py = para.t + para.h / 2;
      var folga = 4, recuo = 18, ponta = 7;
      var d, seta;
      if (Math.abs(py - dy) < Math.min(de.h, para.h) * 0.55) {
        // Mesma linha: seta horizontal com uma leve onda.
        var dir = px > dx ? 1 : -1;
        var x0 = (dir > 0 ? de.r : de.l) + dir * folga;
        var xa = (dir > 0 ? para.l : para.r) - dir * recuo;
        var x1 = xa - dir * ponta;
        var curva = Math.max(22, Math.abs(x1 - x0) * 0.34);
        d = 'M ' + x0 + ' ' + dy + ' C ' + (x0 + dir * curva) + ' ' + (dy - 10) + ' ' + (x1 - dir * curva) + ' ' + (py + 10) + ' ' + x1 + ' ' + py;
        seta = 'M ' + x1 + ' ' + (py - 5) + ' L ' + xa + ' ' + py + ' L ' + x1 + ' ' + (py + 5);
      } else {
        var y0 = de.b + folga;
        var ya = para.t - recuo;
        var y1 = ya - ponta;
        if (Math.abs(px - dx) > Math.min(de.w, para.w) * 0.25) {
          // Troca de coluna: passa pelo vão entre as linhas, sem cortar os cards de baixo.
          var meio = (y0 + y1) / 2;
          var c = Math.min(30, Math.max(16, (y1 - y0) * 0.38));
          d = 'M ' + dx + ' ' + y0 + ' C ' + dx + ' ' + (meio - c) + ' ' + px + ' ' + (meio + c) + ' ' + px + ' ' + y1;
        } else {
          var cv = Math.max(22, (y1 - y0) * 0.34);
          d = 'M ' + dx + ' ' + y0 + ' C ' + (dx - 10) + ' ' + (y0 + cv) + ' ' + (px + 10) + ' ' + (y1 - cv) + ' ' + px + ' ' + y1;
        }
        seta = 'M ' + (px - 5) + ' ' + y1 + ' L ' + px + ' ' + ya + ' L ' + (px + 5) + ' ' + y1;
      }
      caminhos.push('<path class="linha" d="' + d + '"/><path class="ponta" d="' + seta + '" stroke-width="1.7"/>');
    }
    ligacoes.innerHTML = caminhos.join('');
    // Setas ainda não liberadas ficam "recolhidas" (traço do tamanho da linha) e sem ponta.
    ligacoes.querySelectorAll('.linha').forEach(function (p, i) {
      if (i < setasLiberadas) return;
      var comprimento = p.getTotalLength();
      p.style.strokeDasharray = comprimento;
      p.style.strokeDashoffset = comprimento;
    });
    ligacoes.querySelectorAll('.ponta').forEach(function (p, i) {
      if (i >= setasLiberadas) p.style.opacity = 0;
    });
  }

  // Libera a seta i e desenha a linha + a ponta que estão na página agora.
  function revelarSeta(i) {
    setasLiberadas = Math.max(setasLiberadas, i + 1);
    var linha = ligacoes.querySelectorAll('.linha')[i];
    var ponta = ligacoes.querySelectorAll('.ponta')[i];
    if (!linha) return;
    var comprimento = linha.getTotalLength();
    gsap.fromTo(linha, { strokeDasharray: comprimento, strokeDashoffset: comprimento }, {
      strokeDashoffset: 0,
      duration: 0.24,
      ease: 'power3.out',
      onComplete: function () { linha.style.strokeDasharray = ''; linha.style.strokeDashoffset = ''; }
    });
    if (ponta) gsap.fromTo(ponta, { opacity: 0 }, { opacity: 1, duration: 0.14, delay: 0.25, ease: 'power1.out' });
  }

  // Os cards flutuam devagar (CSS); fora da tela a animação fica parada para não gastar GPU.
  if (fluxo && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      fluxo.classList.toggle('is-parado', !entradas[0].isIntersecting);
    }, { rootMargin: '100px' }).observe(fluxo);
  }

  if (fluxo && ligacoes) {
    desenharLigacoes();
    if ('ResizeObserver' in window) new ResizeObserver(function () { desenharLigacoes(); }).observe(fluxo);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenharLigacoes);
  }

  /* ---------- Processo: detalhes da etapa no diálogo ---------- */
  var dialogo = document.querySelector('[data-etapa-dialogo]');
  if (dialogo && typeof dialogo.showModal === 'function') {
    var campo = function (nome) { return dialogo.querySelector('[data-etapa-' + nome + ']'); };

    document.querySelectorAll('[data-abrir-etapa]').forEach(function (botao) {
      botao.addEventListener('click', function () {
        var card = botao.closest('.processo-card');
        var cards = Array.prototype.slice.call(document.querySelectorAll('.processo-card'));
        campo('icone').innerHTML = card.querySelector('[data-etapa-icone]').innerHTML;
        campo('numero').textContent = 'Etapa ' + (cards.indexOf(card) + 1);
        campo('titulo').textContent = card.querySelector('h3').textContent;
        campo('resumo').textContent = card.querySelector('p').textContent;
        campo('corpo').replaceChildren(card.querySelector('template').content.cloneNode(true));
        dialogo.showModal();
        if (lenis) lenis.stop();
      });
    });

    dialogo.addEventListener('close', function () { if (lenis) lenis.start(); });
    dialogo.querySelector('[data-fechar-etapa]').addEventListener('click', function () { dialogo.close(); });
    // Clique fora do conteúdo (no fundo escurecido) fecha.
    dialogo.addEventListener('click', function (e) { if (e.target === dialogo) dialogo.close(); });
  }

  /* ---------- Resultados: comparador antes/depois ---------- */
  (function () {
    var superficie = document.querySelector('[data-comparador]');
    if (!superficie) return;
    var antes = superficie.querySelector('[data-comparador-antes]');
    var linha = superficie.querySelector('[data-comparador-linha]');
    var alca = superficie.querySelector('[data-comparador-alca]');
    var posicao = 48;
    var arrastando = false;

    function aplicar(valor) {
      posicao = Math.max(0, Math.min(100, valor));
      antes.style.clipPath = 'inset(0 ' + (100 - posicao) + '% 0 0)';
      linha.style.left = posicao + '%';
      var redondo = Math.round(posicao);
      alca.setAttribute('aria-valuenow', redondo);
      alca.setAttribute('aria-valuetext', redondo + '% do cenário anterior visível');
    }
    function peloPonteiro(e) {
      var caixa = superficie.getBoundingClientRect();
      if (caixa.width) aplicar(((e.clientX - caixa.left) / caixa.width) * 100);
    }

    alca.addEventListener('pointerdown', function (e) {
      arrastando = true;
      alca.setPointerCapture(e.pointerId);
      superficie.classList.add('is-arrastando');
      peloPonteiro(e);
    });
    alca.addEventListener('pointermove', function (e) { if (arrastando) peloPonteiro(e); });
    ['pointerup', 'pointercancel'].forEach(function (tipo) {
      alca.addEventListener(tipo, function (e) {
        arrastando = false;
        if (alca.hasPointerCapture(e.pointerId)) alca.releasePointerCapture(e.pointerId);
        superficie.classList.remove('is-arrastando');
      });
    });
    alca.addEventListener('keydown', function (e) {
      var passo = e.shiftKey ? 10 : 5;
      var novo = null;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') novo = posicao - passo;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') novo = posicao + passo;
      if (e.key === 'Home') novo = 0;
      if (e.key === 'End') novo = 100;
      if (novo === null) return;
      e.preventDefault();
      aplicar(novo);
    });
    aplicar(posicao);
  })();

  /* ---------- Formulário de contato ----------
     Envia para a função /api/contato (netlify/functions/contato.mjs), que confere as regras de
     segurança no servidor e repassa ao Netlify Forms. Mesmos campos, nomes e valores do envio
     que funcionava no site React. Mudou um campo? Mude também na função e em scripts/molde-formulario.js. */
  (function () {
    var form = document.querySelector('[data-form-contato]');
    if (!form) return;
    var tocados = {};
    var botao = form.querySelector('[data-enviar]');
    var textoBotao = form.querySelector('[data-enviar-texto]');
    var girando = form.querySelector('[data-enviando]');
    var status = form.querySelector('[data-status]');
    var mensagem = form.elements.message;
    var telefone = form.elements.phone;
    var contador = form.querySelector('[data-contador]');
    var emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var obrigatorios = ['name', 'email', 'phone', 'company', 'subject', 'message'];

    function validar() {
      var v = function (nome) { return form.elements[nome].value.trim(); };
      var erros = {};
      if (!v('name')) erros.name = 'Informe seu nome.';
      if (!v('email')) erros.email = 'Informe seu e-mail.';
      else if (!emailValido.test(v('email'))) erros.email = 'Informe um e-mail válido.';
      var digitos = v('phone').replace(/\D/g, '');
      if (!v('phone')) erros.phone = 'Informe seu telefone.';
      else if (digitos.length < 8 || digitos.length > 15) erros.phone = 'Informe um telefone válido.';
      if (!v('company')) erros.company = 'Informe o nome da empresa.';
      if (!form.elements.subject.value) erros.subject = 'Selecione um assunto.';
      if (!v('message')) erros.message = 'Conte brevemente sobre o projeto.';
      else if (v('message').length < 10) erros.message = 'Escreva pelo menos 10 caracteres.';
      return erros;
    }

    // Máscara do telefone: (00) 00000-0000. Apagar um separador apaga o dígito ao lado,
    // e o cursor continua depois do mesmo dígito em que estava.
    // Número colado ou autopreenchido com o código do país (+55 34 ...) perde o 55.
    function formatarTelefone(valor, colado) {
      var digitos = valor.replace(/\D/g, '');
      if (colado && digitos.length > 11 && digitos.indexOf('55') === 0) digitos = digitos.slice(2);
      digitos = digitos.slice(0, 11);
      if (!digitos) return '';
      if (digitos.length <= 2) return '(' + digitos;
      var local = digitos.slice(2);
      var corte = digitos.length === 11 ? 5 : 4;
      return '(' + digitos.slice(0, 2) + ') ' + local.slice(0, corte) + (local.length > corte ? '-' + local.slice(corte) : '');
    }
    var telefoneAnterior = '';
    telefone.addEventListener('input', function (e) {
      var valor = telefone.value;
      var cursor = telefone.selectionStart == null ? valor.length : telefone.selectionStart;
      var tipo = e.inputType || '';
      if (tipo.indexOf('delete') === 0 && valor.replace(/\D/g, '') === telefoneAnterior.replace(/\D/g, '')) {
        if (tipo === 'deleteContentBackward') {
          var indice = valor.slice(0, cursor).search(/\d\D*$/);
          if (indice >= 0) {
            valor = valor.slice(0, indice) + valor.slice(indice + 1);
            cursor = indice;
          }
        } else if (tipo === 'deleteContentForward') {
          var avanco = valor.slice(cursor).search(/\d/);
          if (avanco >= 0) valor = valor.slice(0, cursor + avanco) + valor.slice(cursor + avanco + 1);
        }
      }
      var digitosAntes = valor.slice(0, cursor).replace(/\D/g, '').length;
      var formatado = formatarTelefone(valor, tipo !== 'insertText' && tipo.indexOf('delete') !== 0);
      telefone.value = formatado;
      telefoneAnterior = formatado;
      var posicao = 0;
      for (var vistos = 0; posicao < formatado.length && vistos < digitosAntes; posicao++) {
        if (/\d/.test(formatado[posicao])) vistos++;
      }
      if (document.activeElement === telefone) telefone.setSelectionRange(posicao, posicao);
    });

    // Texto da opção escolhida ("2–5 pessoas"), não o value interno ("2-5").
    function textoEscolhido(select) {
      return select.value ? select.options[select.selectedIndex].text : '';
    }

    // Os mesmos campos, na mesma ordem e com os mesmos valores do envio do site React.
    function dadosDoEnvio() {
      var campo = function (nome) { return form.elements[nome].value; };
      return new URLSearchParams({
        name: campo('name'),
        email: campo('email'),
        phone: campo('phone'),
        company: campo('company'),
        teamSize: campo('teamSize'),
        teamSizeLabel: textoEscolhido(form.elements.teamSize),
        subjectId: campo('subject'),
        subject: textoEscolhido(form.elements.subject),
        message: campo('message'),
        'bot-field': campo('bot-field')
      });
    }

    function mostrarErros(erros) {
      obrigatorios.forEach(function (nome) {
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
      status.className = 'mt-4 min-h-0 text-sm' + (tipo === 'sucesso' ? ' text-success' : tipo === 'erro' ? ' text-error' : '');
    }

    form.addEventListener('focusout', function (e) {
      if (obrigatorios.indexOf(e.target.name) === -1) return;
      tocados[e.target.name] = true;
      mostrarErros(validar());
    });
    form.addEventListener('input', function (e) {
      if (e.target === mensagem) contador.textContent = mensagem.value.length + ' / 3000';
      if (tocados[e.target.name]) mostrarErros(validar());
      if (status.textContent) definirStatus('', '');
    });
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'subject') return;
      tocados.subject = true;
      mostrarErros(validar());
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      obrigatorios.forEach(function (n) { tocados[n] = true; });
      var erros = validar();
      mostrarErros(erros);
      var primeiro = obrigatorios.filter(function (n) { return erros[n]; })[0];
      if (primeiro) {
        form.elements[primeiro].focus();
        return;
      }

      botao.disabled = true;
      girando.hidden = false;
      textoBotao.textContent = 'Enviando...';
      form.setAttribute('aria-busy', 'true');

      fetch('/api/contato', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: dadosDoEnvio().toString() })
        .then(function (resposta) {
          if (resposta.status === 429) throw new Error('aguarde');
          if (!resposta.ok) throw new Error('Falha no envio');
          form.reset();
          telefoneAnterior = '';
          tocados = {};
          mostrarErros({});
          contador.textContent = '0 / 3000';
          definirStatus('sucesso', 'Mensagem enviada. Recebemos seu contato e responderemos assim que possível.');
        })
        .catch(function (erro) {
          if (erro.message === 'aguarde') {
            definirStatus('erro', 'Recebemos sua mensagem há pouco. Aguarde alguns minutos para enviar outra.');
            return;
          }
          if (import.meta.env.DEV) console.info('No npm run dev o formulário não envia: a função /api/contato só roda no site publicado no Netlify.');
          definirStatus('erro', 'Não foi possível enviar agora. Revise os dados e tente novamente.');
        })
        .then(function () {
          botao.disabled = false;
          girando.hidden = true;
          textoBotao.textContent = 'Enviar mensagem';
          form.removeAttribute('aria-busy');
        });
    });
  })();

  /* ---------- Quem somos: "o lançamento" ----------
     Rolagem controla tudo: o título se "compila" de caracteres de código para o texto,
     o símbolo da Launch voa pela trajetória deixando o rastro vermelho e, no fim,
     entram o texto, a frase-chave, os compromissos e o botão. */
  (function () {
    var secao = document.querySelector('[data-lancamento]');
    if (!secao) return;
    var palco = secao.querySelector('[data-lancamento-palco]');
    var titulo = secao.querySelector('[data-escrita]');
    var trajeto = secao.querySelector('[data-trajeto]');
    // O pontilhado é a trajetória "oficial"; o rastro vermelho é redesenhado sobre ela.
    var guia = secao.querySelector('.trajeto-rascunho');
    var svg = trajeto.ownerSVGElement;
    var foguete = secao.querySelector('[data-foguete]');
    var blocos = secao.querySelectorAll('[data-lanca]');
    var comprimento = 0;

    // O foguete cresce conforme sobe: começa com metade do tamanho máximo (definido no CSS)
    // e chega ao máximo no fim da rota (no celular, um pouco menor para caber na tela).
    var ROTA_LARGA = 'M 40 860 C 520 885, 860 830, 1060 620 S 1280 280, 1350 210';
    // No celular a pista sobe colada à direita, ao lado da coluna de texto (que ocupa 78% da largura).
    var ROTA_ESTREITA = 'M 40 860 C 520 895, 1150 880, 1230 700 S 1250 330, 1250 235';
    var INICIO_Y = 860;
    var fimY = 210;
    var escalaMin = 0.5;
    var escalaMax = 1;
    function prepararRota() {
      var estreita = window.innerWidth < 640;
      guia.setAttribute('d', estreita ? ROTA_ESTREITA : ROTA_LARGA);
      comprimento = guia.getTotalLength();
      fimY = guia.getPointAtLength(comprimento).y;
      // Tamanho máximo que ainda cabe na tela no ponto final, girado na direção do voo.
      var caixa = svg.getBoundingClientRect();
      var escalaX = caixa.width / 1440;
      var escalaY = caixa.height / 900;
      var a = guia.getPointAtLength(comprimento - 1);
      var b = guia.getPointAtLength(comprimento);
      var giro = Math.atan2((b.x - a.x) * escalaX, -(b.y - a.y) * escalaY);
      var meiaL = foguete.offsetWidth / 2, meiaA = foguete.offsetHeight / 2;
      var ocupaX = meiaL * Math.abs(Math.cos(giro)) + meiaA * Math.abs(Math.sin(giro));
      var ocupaY = meiaL * Math.abs(Math.sin(giro)) + meiaA * Math.abs(Math.cos(giro));
      var folgaX = caixa.width - b.x * escalaX - 6;
      var folgaY = b.y * escalaY - 6;
      escalaMax = Math.max(escalaMin, Math.min(estreita ? 0.75 : 1, folgaX / ocupaX, folgaY / ocupaY));
    }
    prepararRota();

    var fracaoAtual = 0;
    // Leva o foguete ao ponto "fracao" da trajetória, girado na direção do voo e maior quanto mais alto.
    function posicionarFoguete(fracao) {
      fracaoAtual = fracao;
      var caixa = svg.getBoundingClientRect();
      var base = palco.getBoundingClientRect();
      var escalaX = caixa.width / 1440;
      var escalaY = caixa.height / 900;
      var d = Math.max(0.5, Math.min(comprimento - 0.5, comprimento * fracao));
      var a = guia.getPointAtLength(d - 0.5);
      var b = guia.getPointAtLength(d + 0.5);
      var x = (caixa.left - base.left) + ((a.x + b.x) / 2) * escalaX;
      var y = (caixa.top - base.top) + ((a.y + b.y) / 2) * escalaY;
      var angulo = Math.atan2((b.y - a.y) * escalaY, (b.x - a.x) * escalaX) * 180 / Math.PI + 90;
      var subida = Math.max(0, Math.min(1, (INICIO_Y - (a.y + b.y) / 2) / (INICIO_Y - fimY)));
      var escala = escalaMin + (escalaMax - escalaMin) * subida;
      foguete.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + angulo + 'deg) scale(' + escala.toFixed(3) + ')';

      // O rastro termina na cauda do foguete (o símbolo tem vãos; uma linha por baixo dele
      // apareceria por eles). É redesenhado como linha até ali, sem tracejado: o tracejado
      // se distorce quando o desenho estica diferente na largura e na altura.
      var pxPorUnidade = Math.hypot((b.x - a.x) * escalaX, (b.y - a.y) * escalaY) / Math.hypot(b.x - a.x, b.y - a.y) || 1;
      var folga = (foguete.offsetHeight * escala / 2 + 10) / pxPorUnidade;
      var visivel = Math.max(0, comprimento * fracao - folga);
      var pontos = [];
      var passos = Math.max(1, Math.ceil(visivel / 10));
      for (var i = 0; i <= passos && visivel > 0; i++) {
        var q = guia.getPointAtLength(visivel * i / passos);
        pontos.push((i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1));
      }
      trajeto.setAttribute('d', pontos.join(' '));
    }

    function estadoFinal() {
      posicionarFoguete(1);
    }

    if (reduzMovimento) {
      estadoFinal();
      window.addEventListener('resize', function () { prepararRota(); posicionarFoguete(1); });
      return;
    }

    // Quebra o título em palavras > letras (o h2 mantém o texto inteiro para leitores de tela).
    var texto = titulo.textContent.trim();
    titulo.setAttribute('aria-label', texto);
    titulo.textContent = '';
    var glifos = '<>/{}[]#01_=+*;:';
    var sorteio = function () { return glifos.charAt(Math.floor(Math.random() * glifos.length)); };
    var letras = [];
    texto.split(' ').forEach(function (palavra, i) {
      if (i) titulo.appendChild(document.createTextNode(' '));
      var embrulho = document.createElement('span');
      embrulho.className = 'palavra';
      embrulho.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(palavra, function (ch) {
        var letra = document.createElement('span');
        letra.className = 'letra';
        letra.textContent = ch;
        letra.setAttribute('data-g', sorteio());
        embrulho.appendChild(letra);
        letras.push(letra);
      });
      titulo.appendChild(embrulho);
    });

    // Progresso 0→1: a "onda" vermelha passa pelas letras e deixa o texto resolvido para trás.
    var ultimoProgresso = -1;
    function compilar(progresso) {
      if (Math.abs(progresso - ultimoProgresso) < 0.002) return;
      ultimoProgresso = progresso;
      var frente = progresso * (letras.length + 8);
      letras.forEach(function (letra, i) {
        var pronta = i < frente - 8;
        var ativa = !pronta && i < frente;
        letra.classList.toggle('pronta', pronta);
        letra.classList.toggle('ativa', ativa);
        if (ativa) letra.setAttribute('data-g', sorteio());
      });
    }

    gsap.set(blocos, { opacity: 0, y: 26 });
    compilar(0);
    posicionarFoguete(0);

    function montar(fixar) {
      var linha = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: fixar ? palco : secao,
          start: fixar ? 'top top' : 'top 75%',
          end: fixar ? '+=160%' : 'bottom 65%',
          pin: fixar,
          scrub: 0.6,
          onUpdate: function (st) {
            var p = st.progress;
            compilar(Math.min(1, p / 0.6));
            posicionarFoguete(Math.min(1, p / 0.85));
          }
        }
      });
      linha.to(blocos[0], { opacity: 1, y: 0, duration: 0.15, ease: 'power2.out' }, 0.52)
        .to(blocos[1], { opacity: 1, y: 0, duration: 0.15, ease: 'power2.out' }, 0.7)
        .to({}, { duration: 0.09 }, 0.91);
      return function () {
        linha.scrollTrigger && linha.scrollTrigger.kill();
        linha.kill();
      };
    }

    // Desktop: a seção fica fixa durante o voo. Celular: a animação acompanha a passagem da seção.
    gsap.matchMedia().add({ fixar: '(min-width: 1024px)', solto: '(max-width: 1023px)' }, function (ctx) {
      return montar(ctx.conditions.fixar);
    });
    // Mudou o tamanho da janela: o desenho da trajetória muda junto, então o foguete é reposicionado.
    window.addEventListener('resize', function () { ultimoProgresso = -1; prepararRota(); posicionarFoguete(fracaoAtual); });
  })();

  /* ---------- Animações de entrada (GSAP + ScrollTrigger) ----------
     Hero: uma sequência única ao abrir a página, com o símbolo 3D chegando junto.
     Demais seções: elementos com data-reveal surgem de leve ao entrar na tela. */
  if (comAnimacao) {
    window.__animOk = true;

    var linhaDoTempo = gsap.timeline({ defaults: { ease: 'power3.out' } });
    linhaDoTempo.fromTo('[data-hero]', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 });
    linhaDoTempo.fromTo('[data-hero-logo]', { opacity: 0, y: 34, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform' }, 0.12);

    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: function (elementos) {
        gsap.fromTo(elementos, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: 0.08, overwrite: true });
      }
    });

    // Processo: o card 1 aparece, a seta se desenha, o card 2 aparece... até o 6.
    // Mesmos tempos do site publicado: um passo a cada 0,62 s, seta em 0,24 s.
    if (fluxo && ligacoes) {
      var cardsProcesso = Array.prototype.slice.call(fluxo.querySelectorAll('.processo-card'));
      var mostrarCard = { opacity: 1, y: 0, scale: 1, duration: 0.26, ease: 'power3.out' };
      gsap.set(cardsProcesso, { opacity: 0, y: 12, scale: 0.985 });
      ScrollTrigger.create({
        trigger: fluxo,
        start: 'top 72%',
        once: true,
        onEnter: function () {
          var sequencia = gsap.timeline({
            onComplete: function () {
              setasLiberadas = Infinity;
              gsap.set(cardsProcesso, { clearProps: 'transform,scale' });
            }
          });
          sequencia.to(cardsProcesso[0], mostrarCard, 0);
          for (var i = 1; i < cardsProcesso.length; i++) {
            var inicioSeta = 0.18 + (i - 1) * 0.62;
            sequencia.call(revelarSeta, [i - 1], inicioSeta);
            sequencia.to(cardsProcesso[i], mostrarCard, inicioSeta + 0.33);
          }
        }
      });
    }

    // Recalcula posições quando imagens lazy terminam de carregar.
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
    raiz.classList.remove('js-anim');
  }

  /* ---------- Partículas no fundo do hero (tsParticles) ----------
     Carregadas só depois da página pronta, para não atrasar o primeiro carregamento
     (o import dinâmico vira um arquivo separado no build). */
  function iniciarParticulas() {
    if (reduzMovimento || !document.getElementById('hero-particulas')) return;
    var celular = window.innerWidth < 768;
    Promise.all([import('@tsparticles/engine'), import('@tsparticles/slim')]).then(function (modulos) {
      var tsParticles = modulos[0].tsParticles;
      return modulos[1].loadSlim(tsParticles).then(function () {
        return tsParticles.load({
          id: 'hero-particulas',
          options: {
            fullScreen: { enable: false },
            fpsLimit: 60,
            detectRetina: true,
            background: { color: 'transparent' },
            particles: {
              number: { value: celular ? 24 : 55 },
              color: { value: ['#ff2436', '#fafafa'] },
              shape: { type: 'circle' },
              opacity: { value: { min: 0.12, max: 0.5 } },
              size: { value: { min: 1, max: 3 } },
              move: { enable: true, speed: 0.45, direction: 'top', random: true, straight: false, outModes: { default: 'out' } }
            },
            interactivity: { events: { onHover: { enable: false }, onClick: { enable: false } } }
          }
        });
      });
    }).catch(function (erro) { console.warn('Partículas não iniciadas:', erro); });
  }

  function quandoOcioso(fn) {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 300);
  }

  if (document.readyState === 'complete') quandoOcioso(iniciarParticulas);
  else window.addEventListener('load', function () { quandoOcioso(iniciarParticulas); });
})();
