/* =====================================================================
   COMPORTAMENTO DA LANDING PAGE DA LAUNCH
   Base do landing-kit (WhatsApp, cabeçalho, menu, Lenis, GSAP) + peças da Launch:
   banner com partículas e símbolo 3D, abas de serviço, processo em trilha com diálogo,
   resultados com o antes virando depois e formulário de contato.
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

  /* ---------- Processo: trilha que acende etapa por etapa ----------
     Cada etapa fica pronta quando entra na tela, e as prontas acendem em ordem: o trecho
     vermelho da anterior avança (.ligada) e, ao chegar, a etapa acende (.acesa).
     No desktop a sequência corre inteira quando a trilha aparece; no celular ela acompanha a rolagem.
     Sem animação, o CSS já mostra tudo aceso. */
  (function () {
    var trilha = document.querySelector('[data-etapas]');
    if (!trilha || !comAnimacao || !('IntersectionObserver' in window)) return;
    var etapas = Array.prototype.slice.call(trilha.querySelectorAll('.etapa'));
    var prontas = 0; // a etapa N entrou na tela: ela e as anteriores podem acender
    var acesas = 0;
    var ocupada = false;

    function avancar() {
      if (ocupada || acesas >= prontas) return;
      var etapa = etapas[acesas];
      var anterior = etapas[acesas - 1];
      var acender = function () {
        etapa.classList.add('acesa');
        acesas++;
        setTimeout(function () { ocupada = false; avancar(); }, 160);
      };
      // Etapa que já passou para cima da tela (rolagem rápida) acende na hora.
      if (etapa.getBoundingClientRect().bottom < 0) {
        if (anterior) anterior.classList.add('ligada');
        etapa.classList.add('acesa');
        acesas++;
        avancar();
        return;
      }
      ocupada = true;
      if (anterior) {
        anterior.classList.add('ligada');
        setTimeout(acender, 380); // mesmo tempo da transição do trecho no CSS
      } else {
        acender();
      }
    }

    var largo = window.matchMedia('(min-width: 64rem)');
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.target === trilha) {
          // Desktop: as 6 dividem a mesma faixa; com a trilha à vista, a sequência corre inteira.
          if (largo.matches && entrada.intersectionRatio >= 0.74) prontas = etapas.length;
          return;
        }
        if (entrada.intersectionRatio < 0.59) return; // 60% da etapa na tela
        prontas = Math.max(prontas, etapas.indexOf(entrada.target) + 1);
        observador.unobserve(entrada.target);
      });
      avancar();
    }, { threshold: [0.6, 0.75] });
    observador.observe(trilha);
    etapas.forEach(function (etapa) { observador.observe(etapa); });
  })();

  /* ---------- Processo: etapa escolhida ----------
     Clicar no cartão ou no ícone destaca a etapa: contorno vermelho e o cartão se afasta da
     trilha (o de cima sobe, o de baixo desce). Clicar de novo na mesma desfaz. */
  (function () {
    var trilha = document.querySelector('[data-etapas]');
    if (!trilha) return;
    trilha.addEventListener('click', function (e) {
      var alvo = e.target.closest('.etapa-cartao, .etapa-num');
      if (!alvo) return;
      var etapa = alvo.closest('.etapa');
      // Enquanto a etapa não acendeu, o cartão ainda nem apareceu.
      if (raiz.classList.contains('js-anim') && !etapa.classList.contains('acesa')) return;
      var jaEscolhida = etapa.classList.contains('escolhida');
      // "Ver detalhes" sempre deixa a etapa escolhida: é a que está sendo lida.
      var pelosDetalhes = !!e.target.closest('[data-abrir-etapa]');
      trilha.querySelectorAll('.etapa.escolhida').forEach(function (outra) { outra.classList.remove('escolhida'); });
      if (!jaEscolhida || pelosDetalhes) etapa.classList.add('escolhida');
    });
  })();

  /* ---------- Processo: detalhes da etapa no diálogo ---------- */
  var dialogo = document.querySelector('[data-etapa-dialogo]');
  if (dialogo && typeof dialogo.showModal === 'function') {
    var campo = function (nome) { return dialogo.querySelector('[data-etapa-' + nome + ']'); };

    document.querySelectorAll('[data-abrir-etapa]').forEach(function (botao) {
      botao.addEventListener('click', function () {
        var etapa = botao.closest('.etapa');
        var etapas = Array.prototype.slice.call(document.querySelectorAll('.etapa'));
        campo('icone').innerHTML = etapa.querySelector('[data-etapa-icone]').innerHTML;
        campo('numero').textContent = 'Etapa ' + (etapas.indexOf(etapa) + 1);
        campo('titulo').textContent = etapa.querySelector('.etapa-titulo').textContent;
        campo('resumo').textContent = etapa.querySelector('.etapa-resumo').textContent;
        campo('corpo').replaceChildren(etapa.querySelector('template').content.cloneNode(true));
        dialogo.showModal();
        if (lenis) lenis.stop();
      });
    });

    dialogo.addEventListener('close', function () { if (lenis) lenis.start(); });
    dialogo.querySelector('[data-fechar-etapa]').addEventListener('click', function () { dialogo.close(); });
    // Clique fora do conteúdo (no fundo escurecido) fecha.
    dialogo.addEventListener('click', function (e) { if (e.target === dialogo) dialogo.close(); });
  }

  /* ---------- Resultados: do antes para o depois ----------
     O palco vem no "depois" (é o que fica sem JS). Com animação, ele começa no "antes" e,
     quando os cartões aparecem, espera um instante para a bagunça ser vista e vira o "depois"
     sozinho, uma vez só. O seletor Antes/Depois troca quando a pessoa quiser. */
  (function () {
    var palco = document.querySelector('[data-viradas]');
    if (!palco) return;
    var botoes = Array.prototype.slice.call(palco.querySelectorAll('[data-estado-alvo]'));
    var cenas = Array.prototype.slice.call(palco.querySelectorAll('[data-cena]'));
    var lista = palco.querySelector('.viradas');
    var espera = null;
    // Sem animação, ou com o palco já na tela ao carregar (link direto), fica no depois.
    var automatica = comAnimacao && 'IntersectionObserver' in window && palco.getBoundingClientRect().top > window.innerHeight;

    function mostrar(estado) {
      palco.setAttribute('data-estado', estado);
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-estado-alvo') === estado)); });
      cenas.forEach(function (c) { c.setAttribute('aria-hidden', String(c.getAttribute('data-cena') !== estado)); });
    }

    botoes.forEach(function (botao) {
      botao.addEventListener('click', function () {
        automatica = false;
        clearTimeout(espera);
        mostrar(botao.getAttribute('data-estado-alvo'));
      });
    });

    if (!automatica) return;
    mostrar('antes');
    var observador = new IntersectionObserver(function (entradas) {
      if (!automatica) { observador.disconnect(); return; }
      clearTimeout(espera);
      if (entradas[0].intersectionRatio < 0.59) return; // 60% dos cartões na tela
      espera = setTimeout(function () {
        automatica = false;
        observador.disconnect();
        mostrar('depois');
      }, 1400);
    }, { threshold: [0, 0.6] });
    observador.observe(lista);
  })();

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
    reservar();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reservar);
    var espera = null;
    window.addEventListener('resize', function () {
      clearTimeout(espera);
      espera = setTimeout(reservar, 150);
    });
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
     A rolagem conduz a cena: o título se "compila" de caracteres de código para o texto e o
     símbolo passa por rascunho (traço), obra (corpo vermelho subindo), ignição (chama, fumaça,
     tremor) e voo (sobe até o topo, com rastro e riscos de velocidade). No desktop tudo
     acontece com a seção fixa; no celular, o título acompanha a rolagem e a cena se apresenta
     sozinha quando aparece inteira. */
  (function () {
    var secao = document.querySelector('[data-lancamento]');
    if (!secao) return;
    var palco = secao.querySelector('[data-lancamento-palco]');
    var titulo = secao.querySelector('[data-escrita]');
    var cena = secao.querySelector('[data-lancamento-cena]');
    var nave = cena.querySelector('[data-nave]');
    var contorno = cena.querySelector('[data-contorno]');
    var corpo = cena.querySelector('[data-corpo]');
    var chama = cena.querySelector('[data-chama]');
    var brilho = cena.querySelector('[data-brilho]');
    var planta = cena.querySelector('[data-planta]');
    var base = cena.querySelector('[data-base]');
    var rastro = cena.querySelector('[data-rastro]');
    var riscosCaixa = cena.querySelector('[data-riscos]');
    var riscos = Array.prototype.slice.call(riscosCaixa.querySelectorAll('i'));
    var fumaca = Array.prototype.slice.call(cena.querySelectorAll('[data-fumaca] i'));
    var blocos = secao.querySelectorAll('[data-lanca]');

    // Traços do rascunho: cópias dos caminhos do símbolo (#marca), cada um com comprimento 1.
    var tracos = Array.prototype.map.call(document.querySelectorAll('#marca path'), function (caminho) {
      var traco = caminho.cloneNode();
      traco.setAttribute('pathLength', '1');
      contorno.firstElementChild.appendChild(traco);
      return traco;
    });

    // Quanto a nave sobe: da plataforma (.cena-base) até o topo da pista, onde o CSS a deixa.
    var subida = 0;
    var alturaRiscos = 0;
    function medir() {
      subida = Math.max(0, base.offsetTop - nave.offsetTop - nave.offsetHeight);
      alturaRiscos = riscosCaixa.offsetHeight;
    }

    var faixa = function (p, de, ate) { return Math.max(0, Math.min(1, (p - de) / (ate - de))); };
    var suave = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var lados = [-1, 1, -0.55, 0.55, -1.5, 1.5];
    var velocidades = [1.6, 2.3, 1.2, 2.8, 1.9, 1.4, 2.5, 1.7];
    var progressoCena = 1;

    // Desenha a cena no ponto p (0 = plataforma vazia, 1 = símbolo pronto no topo).
    function cenaEm(p) {
      progressoCena = p;
      var desenho = faixa(p, 0.02, 0.3);
      var obra = faixa(p, 0.28, 0.5);
      var ignicao = faixa(p, 0.48, 0.58);
      var voo = faixa(p, 0.56, 0.9);
      var pouso = faixa(p, 0.88, 1);
      var altura = suave(voo);

      tracos.forEach(function (t) { t.style.strokeDashoffset = (1 - desenho).toFixed(4); });
      contorno.style.opacity = (Math.min(1, desenho * 4) * (1 - obra)).toFixed(3);
      corpo.style.clipPath = 'inset(' + ((1 - obra) * 100).toFixed(2) + '% -60% -60% -60%)';
      planta.style.opacity = (Math.min(1, desenho * 2.5) * (1 - faixa(p, 0.5, 0.62))).toFixed(3);
      brilho.style.opacity = (obra * 0.55 + ignicao * 0.45).toFixed(3);

      chama.style.opacity = ignicao.toFixed(3);
      chama.style.setProperty('--chama', (ignicao * (0.75 + 0.5 * Math.sin(Math.PI * voo)) * (1 - 0.3 * pouso)).toFixed(3));
      nave.classList.toggle('acesa', ignicao > 0);
      // Tremor da ignição: some quando a nave ganha velocidade.
      var tremor = ignicao * (1 - voo) * Math.sin(p * 700) * 1.6;
      nave.style.transform = 'translate(' + tremor.toFixed(2) + 'px,' + (subida * (1 - altura)).toFixed(1) + 'px)';
      nave.classList.toggle('no-ar', p >= 0.999);
      rastro.style.transform = 'scaleY(' + altura.toFixed(4) + ')';

      fumaca.forEach(function (nuvem, i) {
        var t = faixa(p, 0.5 + i * 0.012, 0.8);
        nuvem.style.opacity = (Math.sin(Math.PI * t) * 0.8).toFixed(3);
        nuvem.style.transform = 'translate(' + (lados[i] * 55 * t).toFixed(1) + 'px,' + (-14 * t).toFixed(1) + 'px) scale(' + (0.3 + 1.5 * t).toFixed(3) + ')';
      });

      riscosCaixa.style.opacity = Math.sin(Math.PI * voo).toFixed(3);
      riscos.forEach(function (risco, i) {
        var y = (voo * velocidades[i] * alturaRiscos * 2.2) % (alturaRiscos * 1.25) - alturaRiscos * 0.25;
        risco.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      });

      cena.style.setProperty('--alt', altura.toFixed(4));
      cena.classList.toggle('chegou', pouso > 0.5);
    }

    medir();
    window.addEventListener('resize', function () { medir(); cenaEm(progressoCena); });

    if (reduzMovimento) {
      cenaEm(1);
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
    cenaEm(0);

    function montar(fixar) {
      var gatilhos = [];
      if (fixar) {
        // Desktop: seção fixa; título, cena e textos numa linha do tempo só.
        var linha = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: palco,
            start: 'top top',
            end: '+=180%',
            pin: true,
            scrub: 0.6,
            onUpdate: function (st) {
              compilar(Math.min(1, st.progress / 0.45));
              cenaEm(st.progress);
            }
          }
        });
        linha.to(blocos[0], { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.55)
          .to(blocos[1], { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.72)
          .to({}, { duration: 0.16 }, 0.84);
        gatilhos.push(linha);
      } else {
        // Celular: cada parte acompanha a própria passagem pela tela.
        gatilhos.push(ScrollTrigger.create({
          trigger: titulo, start: 'top 85%', end: 'top 40%', scrub: 0.4,
          onUpdate: function (st) { compilar(st.progress); }
        }));
        // A cena se apresenta sozinha quando aparece inteira: rolando rápido, o show não se perde.
        var show = { p: 0 };
        gatilhos.push(ScrollTrigger.create({
          trigger: cena, start: 'bottom 92%', once: true,
          onEnter: function () {
            gatilhos.push(gsap.to(show, { p: 1, duration: 3.8, ease: 'none', onUpdate: function () { cenaEm(show.p); } }));
          }
        }));
        gatilhos.push(gsap.to(blocos, {
          opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.12,
          scrollTrigger: { trigger: blocos[0], start: 'top 88%', once: true }
        }));
      }
      return function () {
        gatilhos.forEach(function (g) {
          if (g.scrollTrigger) g.scrollTrigger.kill();
          g.kill();
        });
      };
    }

    // Desktop: a seção fica fixa durante o voo. Celular: a animação acompanha a passagem da seção.
    gsap.matchMedia().add({ fixar: '(min-width: 1024px)', solto: '(max-width: 1023px)' }, function (ctx) {
      return montar(ctx.conditions.fixar);
    });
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

    // Recalcula posições quando imagens lazy terminam de carregar.
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
    raiz.classList.remove('js-anim');
  }

  /* ---------- Partículas no fundo (tsParticles): hero e, bem mais suaves, os fundos únicos das seções escuras ----------
     Carregadas só depois da página pronta, para não atrasar o primeiro carregamento
     (o import dinâmico vira um arquivo separado no build). Fora da tela, cada fundo pausa sozinho. */
  function iniciarParticulas() {
    if (reduzMovimento) return;
    var celular = window.innerWidth < 768;
    var fundos = [
      { id: 'hero-particulas', quantidade: celular ? 24 : 55, opacidade: { min: 0.12, max: 0.5 }, tamanho: { min: 1, max: 3 }, velocidade: 0.45 },
      { id: 'fundo-particulas', quantidade: celular ? 16 : 34, opacidade: { min: 0.1, max: 0.34 }, tamanho: { min: 0.8, max: 2.2 }, velocidade: 0.28 },
      { id: 'contato-particulas', quantidade: celular ? 16 : 34, opacidade: { min: 0.1, max: 0.34 }, tamanho: { min: 0.8, max: 2.2 }, velocidade: 0.28 }
    ].filter(function (f) { return document.getElementById(f.id); });
    if (!fundos.length) return;
    Promise.all([import('@tsparticles/engine'), import('@tsparticles/slim')]).then(function (modulos) {
      var tsParticles = modulos[0].tsParticles;
      return modulos[1].loadSlim(tsParticles).then(function () {
        return Promise.all(fundos.map(function (f) {
          return tsParticles.load({
            id: f.id,
            options: {
              fullScreen: { enable: false },
              fpsLimit: 60,
              detectRetina: true,
              pauseOnOutsideViewport: true,
              background: { color: 'transparent' },
              particles: {
                number: { value: f.quantidade },
                color: { value: ['#ff2436', '#fafafa'] },
                shape: { type: 'circle' },
                opacity: { value: f.opacidade },
                size: { value: f.tamanho },
                move: { enable: true, speed: f.velocidade, direction: 'top', random: true, straight: false, outModes: { default: 'out' } }
              },
              interactivity: { events: { onHover: { enable: false }, onClick: { enable: false } } }
            }
          });
        }));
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
