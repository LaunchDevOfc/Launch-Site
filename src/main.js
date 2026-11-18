/* =====================================================================
   COMPORTAMENTO DO SITE DA LAUNCH DEV
   WhatsApp, cabeçalho, menu, rolagem suave (Lenis), serviços, animações ao aparecer,
   FAQ e formulário de contato. As animações de fundo e a decolagem do banner são só CSS.
   ===================================================================== */
import Lenis from 'lenis';
import './icons.js';

(function () {
  'use strict';

  window.__animOk = true;

  var SITE = window.SITE || {};
  var raiz = document.documentElement;
  var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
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
    lenis = new Lenis({ duration: 1.1, autoRaf: true });
  }

  function rolarAte(alvo, depois) {
    var foco = function () {
      if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
      alvo.focus({ preventScroll: true });
      if (depois) depois();
    };
    var desconto = header ? header.offsetHeight : 0;
    if (lenis) {
      lenis.scrollTo(alvo, { offset: -desconto, onComplete: foco });
    } else {
      window.scrollTo({ top: alvo.getBoundingClientRect().top + window.scrollY - desconto, behavior: reduzMovimento ? 'auto' : 'smooth' });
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

  /* ---------- Ao aparecer ----------
     O que muda, a contagem do processo e o símbolo do Quem somos recebem .visto uma vez,
     quando entram na tela (o CSS faz a animação). */
  var aparecer = document.querySelectorAll('[data-ao-aparecer]');
  if ('IntersectionObserver' in window) {
    var aoAparecer = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add('visto');
        aoAparecer.unobserve(entrada.target);
      });
    }, { threshold: 0.25 });
    aparecer.forEach(function (el) { aoAparecer.observe(el); });

    // Fundos de universo e ilustrações dos serviços param de se mexer fora da tela.
    var fora = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        entrada.target.classList.toggle(entrada.target.classList.contains('ceu') ? 'pausado' : 'fora', !entrada.isIntersecting);
      });
    }, { rootMargin: '100px 0px' });
    document.querySelectorAll('.ceu, [data-ilustra]').forEach(function (el) { fora.observe(el); });
  } else {
    aparecer.forEach(function (el) { el.classList.add('visto'); });
  }

  /* ---------- Símbolo 3D do banner inclina seguindo o mouse ----------
     Escreve transform/opacity direto nos elementos que mudam: o navegador não recalcula
     as 15 camadas a cada movimento. Só no computador e sem movimento reduzido. */
  (function () {
    var palco = document.querySelector('[data-hero-palco]');
    var cena = document.querySelector('[data-hero-cena]');
    if (!palco || !cena || reduzMovimento || !ponteiroFino) return;
    var halo = palco.querySelector('[data-hero-halo]');
    var bloom = palco.querySelector('[data-hero-bloom]');
    var alvo = palco.closest('section') || palco;
    var desejado = { x: 0, y: 0, a: 0 };
    var atual = { x: 0, y: 0, a: 0 };
    var quadro = 0;
    var caixa = null;

    function desenhar() {
      var mexendo = false;
      ['x', 'y', 'a'].forEach(function (k) {
        atual[k] += (desejado[k] - atual[k]) * 0.08;
        if (Math.abs(desejado[k] - atual[k]) > 0.002) mexendo = true;
        else atual[k] = desejado[k];
      });
      var x = atual.x, y = atual.y, a = atual.a;
      if (halo) halo.style.transform = 'translate(' + x * 16 + 'px, ' + y * 12 + 'px)';
      if (bloom) bloom.style.opacity = Math.min(1, 0.5 + a * 0.2);
      cena.style.transform = 'rotateX(' + (46 - y * 9) + 'deg) rotateY(' + (16 + x * 14) + 'deg) rotateZ(-12deg)';
      quadro = mexendo ? requestAnimationFrame(desenhar) : 0;
    }
    function animar() { if (!quadro) quadro = requestAnimationFrame(desenhar); }

    alvo.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      caixa = caixa || palco.getBoundingClientRect();
      var cx = caixa.left + caixa.width / 2;
      var cy = caixa.top + caixa.height / 2;
      desejado.x = Math.max(-1, Math.min(1, (e.clientX - cx) / (caixa.width * 1.2)));
      desejado.y = Math.max(-1, Math.min(1, (e.clientY - cy) / (caixa.height * 1.2)));
      desejado.a = 1;
      animar();
    });
    alvo.addEventListener('pointerleave', function () {
      desejado.x = desejado.y = desejado.a = 0;
      animar();
    });
    window.addEventListener('scroll', function () { caixa = null; }, { passive: true });
    window.addEventListener('resize', function () { caixa = null; });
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
    // Mede quando o navegador estiver livre (abrir todas as respostas para medir custa um layout inteiro).
    var quandoLivre = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };
    quandoLivre(reservar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { quandoLivre(reservar); });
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
      status.className = 'status' + (tipo === 'sucesso' ? ' sucesso' : tipo === 'erro' ? ' erro' : '');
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

  /* ---------- PROVISÓRIO: seletor das paletas em teste ----------
     Troca data-paleta no <html> e lembra a escolha neste navegador. Sai quando uma for escolhida. */
  (function () {
    var botoes = Array.prototype.slice.call(document.querySelectorAll('[data-paleta-opcao]'));
    if (!botoes.length) return;
    function marcar() {
      var atual = raiz.getAttribute('data-paleta');
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-paleta-opcao') === atual)); });
    }
    botoes.forEach(function (botao) {
      botao.addEventListener('click', function () {
        var paleta = botao.getAttribute('data-paleta-opcao');
        raiz.setAttribute('data-paleta', paleta);
        try { localStorage.setItem('launch-paleta-v2', paleta); } catch (e) {}
        marcar();
      });
    });
    marcar();
  })();
})();
