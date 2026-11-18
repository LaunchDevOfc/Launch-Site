# Briefing: Launch Dev (software house)

## 1. O que já existe

- **Quem é:** uma software house pequena que desenvolve software sob medida para empresas
  que precisam transformar uma operação real em uma solução que funciona.
- **Para quem:** donos e gestores de pequenas e médias empresas que ainda tocam a operação
  em planilhas, controles soltos e tarefas manuais.
- **Trabalho principal da página:** começar uma conversa. Caminho principal: o formulário
  (função `/api/contato` + Netlify Forms, ver README); WhatsApp como atalho.
- **Serviços (6):** Landing Pages, Sistemas Personalizados, Automação Inteligente,
  Dashboards e Gestão, Atendimento com IA, Orçamentos Digitais Personalizados.
- **Processo (6 etapas reais, em ordem):** Primeira conversa → Discussão interna e desenho →
  Alinhamento e contrato → Desenvolvimento → Testes com o cliente → Entrega final e suporte.
- **Logo:** símbolo (seta + duas aletas = foguete) e a escrita LAUNCH DEV em letras largas com
  cantos chanfrados. A escrita foi vetorizada (`<symbol id="logo-escrita">` no `index.html`),
  então letras e símbolo trocam de cor com a paleta.
- Nada inventado: sem depoimentos, sem nota do Google, sem números de clientes.

### Contatos

- WhatsApp: +55 34 9717-9799
- Instagram: https://www.instagram.com/launch_ofc/
- LinkedIn: https://www.linkedin.com/in/launch-labs/

## 2. Reestruturação (17/11/2026, duas rodadas)

**Rodada 1:** "reestruture o site POR COMPLETO": cores que não agradavam, visual "muito redondinho e meio
infantil", quer profissional e único ("não quero visual repetitivo como outras empresas de TI").

**Rodada 2 (retorno dele):** amou o estilo, a fonte e as pontas chanfradas. Pediu: banner com a logo
grande "como a que já tinha antes", o universo do fundo se mexendo suave, menos poluição, serviços
melhores com animação suave em todas as imagens e **nenhum quadriculado no site** ("se tem uma coisa que
odeio é isso"). Das paletas: "não curti muito, mas tá melhor que antes".

### Sequência

1. **Banner** (escuro): título + 2 botões; à direita, o símbolo 3D grande decola e fica pairando, com a
   chama acesa; inclina seguindo o mouse no computador. Fundo: universo em movimento.
2. **Serviços** (claro): 6 cartões com ilustração animada (Sistemas ocupa 2 colunas) + cartão
   "Seu caso não está na lista?".
3. **O que muda** (escuro): 6 viradas, o antes dá lugar ao depois quando aparecem.
4. **Como trabalhamos** (escuro, mesmo universo): T−5 a T−0; a linha acende e o símbolo do T−0 decola.
5. **Quem somos** (claro): texto + 3 princípios; o símbolo enche de cor e decola.
6. **Dúvidas** (claro): FAQ padrão.
7. **Contato** (escuro): canais + formulário.

### Linguagem visual

- **Cantos chanfrados (45°), nunca arredondados**, tirados das letras da logo.
- **Archivo** (variável, hospedada no site): títulos largos (wdth 116–120, peso 780), texto normal.
  Fontes de reserva com a mesma largura ("Archivo Reserva" e "Archivo Reserva Larga") evitam que a página
  pule quando a fonte chega.
- **Sem quadriculado em lugar nenhum.** Seções claras com fundo liso.
- **Universo** nas seções escuras: 3 camadas de estrelas descendo em velocidades diferentes, nebulosas
  que derivam e um cometa de vez em quando (banner). Tudo em CSS, só `transform`/`opacity`, pausado fora da tela.
- **Ilustrações dos serviços em HTML + CSS** (não imagem): medidas em `cqh`, animações suaves em laço,
  pausadas fora da tela. Nas cores do tema.
- Saíram: sino, menu em gota, partículas, fotos geradas, régua/torre do banner, cotas e grades.

### Paletas em teste (seletor provisório; `?paleta=nome`)

Cometa (padrão: azul-noite + ciano-gelo + menta), Ignição (laranja suave + âmbar), Jade (verde + lima),
Ouro (champanhe + cobre), Coral (coral + damasco sobre petróleo). Todas com contraste conferido: texto de apoio
6:1 ou mais, botões 5,7:1 ou mais. Quando ele escolher: copiar os tokens da escolhida para o `:root`, apagar
os blocos e o seletor marcados PROVISÓRIO (index.html, style.css, main.js) e refazer favicon,
apple-touch e og-image na cor nova.

### Princípios

1. **A peça memorável é o símbolo 3D decolando no banner.** O lançamento se repete, pequeno, no T−0 e no Quem somos.
2. **Numeração só onde há sequência:** as etapas (T−5 a T−0).
3. **Sem enfeite de template:** sem rótulo em caixa alta, sem "→" em botão, sem quadriculado.
4. **Movimento suave:** só `transform` e `opacity`; com movimento reduzido, tudo aparece pronto.

### Medições (17/11/2026, build local)

Lighthouse celular 100/100/100/100 (LCP 1,5 s, CLS 0); computador 100 em tudo.
Rolagem com CPU 4× mais lenta: 1,4% dos quadros acima de 34 ms (mediana 11 ms).

## 3. Publicação

Publicado no Netlify (`netlify.toml`). O formulário usa o Netlify Forms: em outra hospedagem
a página funciona, mas o formulário não envia. Detalhes no README.
