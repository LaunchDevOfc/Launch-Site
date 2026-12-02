# Briefing: Launch Dev (software house)

## 1. O que já existe

Fonte: o site React da Launch Dev (`Projeto Empresa/launch-react`, branch `site-finalizado-v5`).
Todo o texto desta página vem de lá, já aprovado. Nada foi inventado: sem depoimentos,
sem nota do Google, sem números de clientes.

- **Quem é:** uma software house pequena que desenvolve software sob medida para empresas
  que precisam transformar uma operação real em uma solução que funciona.
- **Para quem:** donos e gestores de pequenas e médias empresas que ainda tocam a operação
  em planilhas, controles soltos e tarefas manuais.
- **Trabalho principal da página:** começar uma conversa. O caminho principal é o formulário
  de orçamento (Netlify Forms, com aviso por e-mail); o WhatsApp entra quando houver número.
- **Serviços (6):** Landing Pages, Sistemas Personalizados, Automação Inteligente,
  Dashboards e Gestão, Atendimento com IA, Orçamentos Digitais Personalizados.
- **Processo (6 etapas reais, em ordem):** Primeira conversa → Discussão interna e desenho →
  Alinhamento e contrato → Desenvolvimento → Testes com o cliente → Entrega final e suporte.
- **Identidade:** preto, branco e o vermelho Launch Dev `#D2001C`. Símbolo em SVG (`favicon.svg`)
  e wordmark `img/logo-escrita.webp`. Fontes da marca: Space Grotesk e Inter.

### Contatos

- WhatsApp: +55 34 99717-9799
- Instagram: https://www.instagram.com/launchdev_ofc/
- LinkedIn: https://www.linkedin.com/in/launch-labs/

### Falta (o build avisa)

- Domínio definitivo: `https://launch.net.br/` (canonical, Open Graph, JSON-LD, `robots.txt` e `sitemap.xml`).
- Aviso de novos contatos por e-mail: configurado no painel do Netlify (veja o README).

## 2. Consulta à skill ui-ux-pro-max

`--design-system "custom software development agency B2B"` (salvo em `src/design-system/`).

- **Aproveitado:** padrão "Hero + Features + CTA" com CTA no hero e no fim; checklist de entrega
  (contraste 4,5:1, foco visível, toque ≥ 44 px, sem emoji como ícone, `prefers-reduced-motion`).
- **Descartado:** azul `#2563EB` + laranja, Plus Jakarta Sans e glassmorphism. É a resposta padrão
  dela para "B2B" e não tem nada da marca. As cores e as fontes vêm da identidade da Launch Dev.

## 3. Plano de design (skill frontend-design)

### Cores

| Nome | HEX | Uso |
|---|---|---|
| Preto Launch Dev | `#09090B` | fundo das seções escuras |
| Grafite | `#161618` | superfícies: cards, painel de serviço, formulário |
| Branco | `#FAFAFA` / `#FFFFFF` | texto nas seções escuras / fundo das seções claras |
| Vermelho Launch Dev | `#D2001C` | só ação e seleção: CTA, item ativo, foco em fundo claro |
| Vermelho sinal | `#FF2436` | texto e ícone vermelhos sobre preto (5,2:1) |
| Névoa | `#E6E6E8` | o cenário "Antes" do comparativo |

Dois temas DaisyUI: `launch` (escuro, padrão da página) e `launch-claro` (Processo e FAQ),
trocados com `data-theme` na própria seção. Assim os componentes seguem o tema sem CSS duplicado.

### Tipografia

- **Space Grotesk 700** nos títulos, com espaçamento justo (-0,04em) e entrelinha curta.
- **Inter 400/500/600** no texto, 17 px / 1,6.
- A JetBrains Mono do site React saiu: só servia a rótulos pequenos em monoespaçada.

### Layout

Página escura (tema `launch`), com Processo, Quem somos e FAQ claros (`launch-claro`, via `data-theme`).
O banner usa os componentes dos sites do kit; o resto segue a versão escura aprovada.

```
[header fixo preto: símbolo · Serviços Processo Quem somos Contato · (Vamos conversar) · sino]
[BANNER ........ manchas vermelhas + partículas · slogan "Toda ideia precisa de um Launch Dev" ·
                 2 botões em pílula · 3 selos com ícone | símbolo 3D que segue o mouse]
[SERVIÇOS ...... lista de 6 (abas) | painel: imagem, texto, CTA]
[PROCESSO claro  6 cards brancos flutuando, ícone no círculo vermelho, em serpentina com setas;
                 "Ver detalhes" abre o diálogo · card "Tudo começa com uma conversa."]
[RESULTADOS .... texto + CTA | comparador antes/depois]
[QUEM SOMOS ..... "o lançamento": o título "Do rascunho ao lançamento." se compila de caracteres
                 de código; o símbolo da Launch Dev sai da esquerda embaixo, faz um S ao lado do texto
                 e termina no alto à direita apontando para cima, crescendo conforme sobe;
                 tudo pela rolagem (no desktop a seção fica fixa durante o voo)]
[FAQ claro ..... título fixo | 9 perguntas, uma aberta por vez]
[CONTATO ....... promessa + 3 princípios | formulário]
[rodapé]                                  [menu social flutuante: + que abre WhatsApp, Instagram e LinkedIn]
```

### Princípios

1. **A peça memorável é o símbolo da Launch Dev em 3D no hero.** É a única sequência de abertura;
   o resto da página revela com discrição.
2. **Vermelho é ação.** Nenhum título tem palavra pintada de vermelho.
3. **Numeração só onde há sequência:** as 6 etapas do processo. FAQ e "Quem somos" sem 01/02/03.
4. **Sem enfeite de template:** sem rótulo em caixa alta acima dos títulos, sem "→" nos botões,
   sem animação em loop.

### Revisão contra o "genérico" (o que mudou em relação ao site React)

- *Fundo quase preto com um único acento forte* é um padrão de página gerada. Aqui o preto e o
  vermelho são a marca, então ficam; para não cair no clichê, o vermelho saiu dos títulos e das
  bordas, as seções claras quebram o preto, e a força visual está no símbolo 3D, não em brilhos.
- **Removidos:** rótulos em caixa alta acima dos títulos ("SOFTWARE HOUSE", "NA PRÁTICA"...),
  "→" nos botões, numeração do FAQ e dos pontos do "Quem somos", a malha quadriculada atrás
  do hero, a flutuação contínua da logo e dos cards, a luz que varria a imagem do "Quem somos".
- **Mantido do site React:** o sino do cabeçalho com o selo "1" e o convite "Vamos conversar sobre seu projeto?";
  o menu social flutuante (gooey) com WhatsApp, Instagram e LinkedIn, no lugar do botão de WhatsApp do kit;
  o banner ganhou os componentes dos sites do kit (manchas, partículas, pílulas, selos, card flutuante)
  e os cards do processo trocaram o ícone pelo número da etapa num círculo vermelho.

## 4. Publicação

Publicado no Netlify (`netlify.toml`). O formulário usa o Netlify Forms: em outra hospedagem
a página funciona, mas o formulário não envia. Detalhes no README.

## Ajustes de 19/11/2026 (a partir da versão no ar)

Depois de recusar as versões refeitas do zero (a limpa e a 3D, guardadas no `git stash`), o usuário pediu para
voltar à versão que está no ar (branch `main`) e reestruturar a partir dela. Ficaram a identidade e as seções
aprovadas em outubro (preto + vermelho, logo 3D vermelha no banner, Space Grotesk + Inter, serviços em
índice + painel, processo em trilha, resultados antes/depois, quem somos com o símbolo decolando, FAQ).
Saiu o que deixava com cara de brinquedo:

- sino com notificação no cabeçalho e o convite que ele abria;
- botão "+" flutuante com efeito líquido (no lugar, um botão simples de WhatsApp);
- linhas onduladas no fundo do Processo;
- papel quadriculado, régua de altitude e título com letras "compilando" no Quem somos;
- pílulas arredondadas: botões com o canto chanfrado das letras da logo; cartões, painéis, campos e nós
  da trilha retos (raios do tema DaisyUI em 0).

Lighthouse (build local): celular 85/100/100/100 (LCP 3,5 s), computador 97/100/100/100. O que segura o celular
já vinha da versão no ar: a fonte do Google bloqueia o primeiro desenho e o texto do banner entra animado.

## Reestruturação em 3D (19/11/2026, a partir da versão no ar)

Pedido: "a partir desse site inicial, reestruture por completo, em algo visual 3D". Ficaram a identidade e o
conteúdo do site no ar (preto + vermelho, Space Grotesk + Inter, logo, seções e textos). O 3D (Three.js r186,
em `src/3d/`) entrou nos pontos certos, com acabamento de vitrine e no mesmo material da logo:

- **Banner** (`hero.js`): o símbolo da logo extrudado do próprio SVG, em laca vermelha com reflexo de estúdio,
  dois anéis finos com pontos em órbita, feixe de luz, poeira fina e chama acesa. Inclina com o mouse e decola
  ao rolar. O símbolo em CSS do site no ar fica de reserva até o 3D ficar pronto.
- **Serviços** (`servicos.js`): um objeto 3D por serviço no lugar da foto (navegador + celular, módulos
  empilhados, fluxo com pulso de luz, gráfico de barras, balões de conversa, documentos com selo), em grafite e
  vermelho, cantos chanfrados. Uma tela 3D só, movida para o painel aberto.
- **Quem somos** (`lancamento.js`): o símbolo nasce como traço (contorno sendo desenhado), enche de vermelho de
  baixo para cima, acende e decola, seguindo a mesma rolagem fixa que a seção já tinha.
- **Antes e depois**: no "antes" os cartões flutuam em profundidade (CSS 3D); no "depois" assentam alinhados.
  Sem quadriculado (regra gravada no CLAUDE.md global: nunca usar).
- Processo e Dúvidas passaram para o escuro (o site inteiro no mesmo clima).

Desempenho: o 3D carrega na primeira interação (ou 12 s); as fontes passaram a ser do próprio site; saíram o
Lenis, as partículas (tsParticles) e a deriva das manchas de fundo (girava uma camada de 150% da tela e era a
maior causa de tranco). Lighthouse (build local): celular 89/100/100/100 (LCP 2,6 s), computador 99/100/100/100.
Rolagem com CPU 4× mais lenta: 4,5% dos quadros acima de 34 ms (antes, 45%). `?sem3d` na URL abre a página sem o
3D, para comparar.

## Reformulação de 19/11/2026: a logo que viaja (a partir do site com 3D)

Pedido: tirar os anéis da logo do banner, trocar a paleta (com sugestões no site para escolher), metade preto e
branco e metade a cor da marca, uma logo 3D que acompanha o site inteiro com a decolagem, Etapas onde se vê a
mudança, desenhos novos dos serviços, nada infantil, fonte menos redonda.

- **Ritmo das seções:** banner preto, serviços branco, etapas na cor da marca, resultados preto, quem somos
  branco, dúvidas preto, contato na cor da marca, rodapé preto. Grade de 12 colunas; o texto ocupa um lado e a
  logo o outro.
- **Logo 3D** (`src/3d/logo.js`): sem anéis. Viaja de seção em seção e muda de cor com o fundo.
- **Etapas:** a seção para na tela e a rolagem passa pelas 6 etapas. A logo mostra a obra: traço, peças
  separadas em desenho técnico, encaixe, corpo em primer subindo de baixo, linha de teste com a cor final e
  decolagem.
- **Serviços:** desenhos técnicos isométricos em linha (navegador e celular, módulos empilhados etc.), que se
  traçam ao aparecer e seguem a paleta.
- **Fontes:** Archivo (padrão, larga e reta) nos títulos, Inter no texto. Saiu a Space Grotesk.
- **Paletas em teste:** Vinho (padrão), Floresta, Ignição, Âmbar e Vermelho atual, no seletor PROVISÓRIO.
- Saíram GSAP, DaisyUI, o `icons.js` e as fotos dos serviços. Nada de quadriculado.

Medições (build local, com o Counter-Strike aberto na máquina, então os números oscilam):

- Lighthouse computador: 100/100/100/100.
- Lighthouse celular: 76 a 81 de desempenho e 100 nos outros três. Na mesma hora, a versão anterior marcou
  entre 73 e 96. A versão nova faz menos trabalho de layout (0,9 a 1,2 s, contra 2 s).
- Rolagem com CPU 4× mais lenta: o MSAA da tela 3D era a causa do tranco (27% dos quadros lentos, contra 1% sem
  ele). Saiu, e entrou o governador de resolução.

### Ajustes da mesma noite

Pedido: estrelas nos fundos pretos simulando o universo, serviços "como era antes" e uma decolagem "mais foda".

- **Estrelas** em banner, serviços, quem somos e rodapé (três campos em SVG, cintilando só com opacidade), com
  um brilho leve na cor da marca onde a logo passa.
- **Serviços** voltaram ao formato do site no ar: índice à esquerda e painel com a foto à direita (apresentação
  automática, luz que segue o mouse); no celular, acordeão. As fotos são as do site no ar.
- **Ritmo novo:** banner e serviços pretos, etapas na cor da marca, resultados branco, quem somos preto, dúvidas
  branco, contato na cor da marca.
- **Decolagem** (`src/3d/decolagem.js`): ignição com clarão, tremor e fumaça na plataforma; saída lenta e
  aceleração; chama longa, faíscas, luz laranja na base da logo e rastro de fumaça que fica para trás.


## Refeito do zero em 20/11/2026: o site no espaço

Pedido: "refaça o site do 0, com ambientação no espaço, com modelos 3d, movimentação de objetos, mas não usando a
logo na página inteira"; em "Do rascunho ao lançamento", o foguete decolando; nas Etapas, uma animação diferente
na linha do tempo; cores diferentes e mais vivas para escolher. A versão anterior (rodada 7b, logo que viaja) está
no `git stash` ("backup: rodada 7b logo que viaja + decolagem").

### Conceito

A página é uma missão num espaço só, contínuo: órbita sobre o planeta (banner) → a câmera sobe (serviços) → rota
até a lua com seis faróis (etapas) → os asteroides entram em órbita da lua (resultados) → plataforma de lançamento
(quem somos) → a câmera se afasta (dúvidas) → nascer do sol sobre o planeta (contato). Cada capítulo tem um assunto
3D só; o texto fica do lado esquerdo (no celular, embaixo) sobre um véu escuro.

### Cores (PROVISÓRIO, seis opções vivas)

| Nome | `--marca` | `--marca-2` |
|---|---|---|
| Vermelho Launch Dev (padrão) | `#ff2a44` | `#ff8a3d` |
| Laranja Ignição | `#ff6a13` | `#ffc93c` |
| Amarelo Solar | `#ffd60a` | `#ff7a1a` |
| Verde Aurora | `#1ff28c` | `#c4ff3a` |
| Ciano Plasma | `#14d8ff` | `#6dffcf` |
| Magenta Nebulosa | `#ff2e9a` | `#ff9a4a` |

Neutros: vácuo `#03040a`, painel `rgba(8,10,19,.86–.94)`, texto `#f2f4f8` / `#b0b5c6` / `#858b9f` (5,5:1 no
vácuo). Texto sobre a cor da marca é escuro (`#05060a`, acima de 5:1 nas seis). A cor pinta também o 3D: atmosfera,
luzes das cidades, nebulosa, rota, faróis, luzes da plataforma, foguete e chama.

### Tipografia e forma

Archivo (largura 116%, peso 640) nos títulos; Inter no texto. Cantos cortados a 45° (em cima à esquerda e embaixo à
direita, como as letras da logo) em botões, painéis e campos. Sem rótulo acima dos títulos, sem quadriculado.

### Revisão contra o genérico

- Primeiro impulso: fundo quase preto com um único acento neon. Aqui o preto é o espaço do próprio conceito, e a
  cor viva não fica só em botões: ela é a luz do mundo (atmosfera, cidades, rota, chama), trocável nas seis opções.
- Serviços e FAQ mantêm o formato aprovado (índice + painel com foto; acordeão).
- A logo não viaja mais pela página: aparece só no cabeçalho, no rodapé e como o foguete do Quem somos.


## Rodada 9 (22/11/2026): mais realista e em sequência

Pedido: "gostei muito como vc fez agora", mas "um pouco mais realista"; nas Etapas, o foguete no fio deveria ir direto
até a logo que simula o foguete e servir de carga; reestruturar de novo, ver o que falta, o que colocar ou tirar e
qual ordem eu prefiro.

### Ordem nova

Banner → Serviços → Etapas → **Quem somos** → **Resultados** → Dúvidas → Contato. Quem somos veio para logo depois das
Etapas para a história andar sem corte: a sonda termina a sexta etapa encaixada no foguete e o Quem somos é o
lançamento. Resultados depois do lançamento: primeiro a entrega, depois o efeito dela. O botão do Quem somos, que
voltava para as Etapas, virou "Falar com quem constrói" (leva ao formulário).

### A carga

A sonda das Etapas é a carga. Na sexta etapa ela sai da trajetória, para na frente do foguete, gira de pé, recolhe as
asas solares e entra no canal do meio do símbolo (entre as duas "pernas", embaixo da ponta), que tem a largura certa
para ela. A trajetória some enquanto ela chega (perto da câmera virava um feixe na tela). No Quem somos o braço de
serviço sai, as garras abrem, o motor acende e o foguete decola levando a carga.

### Mais realista

- Terra e Lua com mapas reais da NASA (domínio público): de dia o Blue Marble com nuvens, de noite as luzes das cidades
  do Black Marble 2016 (o Brasil, com São Paulo, Rio e BH, fica embaixo no banner), a Lua com o mosaico do LRO.
- Atmosfera azul que fica laranja no terminador e brilha contra o sol; o banner é um nascer do sol visto da órbita.
- Céu com a Via Láctea em tons reais (antes: nebulosa na cor da marca) e estrelas de cores reais.
- Asteroides com crateras e sombreamento suave (antes: facetados, de jogo).
- Sonda com folha dourada, prato de antena, motor e asas de vidro escuro; balizas pequenas com luz piscando no lugar
  dos faróis com anéis; trajetória fina tracejada no lugar do tubo grosso.
- Plataforma de aço com fosso das chamas, torre de serviço com braço, garras, holofotes e luzes de aviso; sem o
  contorno neon. Sombra real do foguete no deque.
- Foguete em pintura com verniz e um motor de verdade (sino) na abertura em V embaixo; chama com os "diamantes" de
  choque, em cores reais de fogo; fumaça que se espalha rente ao deque.
- A cor da marca ficou só no que é da Launch Dev: foguete, trajetória, luzes de sinalização e a página.

### Saiu

- O foguete nascendo como traço (rascunho): o "do rascunho ao lançamento" agora é a própria sequência Etapas → Quem
  somos.
- Nebulosa avermelhada, atmosfera e luzes da cidade na cor da marca, radiadores e contorno neon da plataforma.

### Corrigido de quebra

O capítulo das Dúvidas era procurado pelo nome errado no `mundo.js` (desde a rodada 8): depois do Quem somos a
câmera ia direto para o Contato. Agora as Dúvidas têm a vista delas (a Lua com o anel, embaixo à esquerda).

### Medições

Rolagem com CPU 4× mais lenta: 0,7 a 0,9% de quadros lentos (0,8% sem o 3D). Lighthouse (build local): celular
97/100/100/100, computador 100/100/100/100.

## Céu azul, mais escuro e com mais estrelas (26/11/2026)

Pedido: fundo mais escuro, mais ênfase nas estrelas e nada da cor rosada nas nebulosas; o brilho tem que ser o azul
que fica em volta das estrelas numa foto da Via Láctea (a referência era uma Via Láctea azul cheia de estrelas).

- As sete nebulosas coloridas (magenta, rosa, violeta) viraram nuvens de estrelas azuis: marinho por fora, azul e
  ciano quase branco no miolo, com veios de poeira escura. A faixa da Via Láctea também ficou azul. Cada trecho da
  viagem continua com uma nuvem ao fundo.
- Fora das nuvens o céu é quase preto (`#010103`; `--vacuo` da página `#010206`).
- Estrelas: 11.000 no campo principal (5.600 no celular), mais fortes; 70 grandes com raios (36 no celular); e uma
  poeira de 30.000 estrelas fracas (12.000 no celular) sorteadas onde a imagem do céu tem brilho azul, para o azul
  parecer feito de estrelas.
- A imagem do céu (`nebulosa*.webp`) agora guarda a cor em sRGB, com mais degraus no escuro. Refeitas também as
  imagens de espera (`poster*.webp`).

Medições: rolagem com CPU 4× mais lenta, 1,4 a 2,0% de quadros lentos (1,2 a 1,8% com o céu anterior, na mesma
máquina e hora); 3D pronto em 4,5 s nos dois. Lighthouse (build local): celular 96/100/100/100, computador
99/100/100/100.

## Botões: ignição (26/11/2026)

O céu azul foi aprovado ("gostei"). Pedido seguinte: reformular todos os botões, "algo mais interativo".

- Principal (cor da marca): texto + bocal à direita com o símbolo da Launch Dev. Com o mouse em cima, o botão puxa de
  leve para o cursor, uma luz segue o mouse e o símbolo decola com chama (sai por cima, volta por baixo). No clique ele
  decola de novo e o bocal solta faíscas de escape. Enviando o formulário, o motor fica ligado (símbolo treme, chama
  acesa) e, quando a mensagem sai, ele decola.
- Contorno: a borda acende onde o mouse está, com um brilho fraco da marca por dentro, e o botão também puxa.
- WhatsApp fixo: com o mouse em cima, o rótulo "Conversar no WhatsApp" desliza para fora e o ícone balança; quando o
  botão aparece, um pulso verde sai de trás dele duas vezes.
- Teclado: o foco dispara a decolagem e mantém o contorno de foco. Movimento reduzido: sem puxão, decolagem e faíscas.
- Ficaram como estavam: a lista de serviços, os pontos da rota das Etapas, o botão do menu e a barra provisória de cor.

Lighthouse (build local): celular 95/100/100/100, computador 99/100/100/100; CLS 0.

### Ajuste (27/11/2026)

Retorno: "você fez com que eles mexam caso passo o mouse, tire isso, e deixa o resto do visual"; "a logo no botão
ficou meio travada".

- Saiu o puxão: o botão (principal e contorno) não sai mais do lugar com o mouse. Ficaram a luz que segue o cursor,
  a borda que acende, o aperto no clique, as faíscas e o WhatsApp como estava.
- Logo destravada. Medido quadro a quadro: a curva única (`--curva`, que freia no fim) valia para cada trecho, então o
  símbolo ficava parado 60 ms agachado, quase parava na borda de cima (5 px em 230 ms, ainda meio visível) e voltava
  arrastando por 400 ms. Agora cada trecho tem a própria curva: agacha, sai acelerando, some ~0,1 s e volta por
  baixo em ~0,5 s (0,9 s no total). E um clique logo depois do mouse entrar não recomeça mais a decolagem do zero (era um
  tranco de volta ao chão no meio da subida).

## Formulário com dois envios (27/11/2026)

Pedido: "o form tem que ter menos obrigação e poder enviar direto no WhatsApp... ou enviar para e-mail, os 2 botões".

- Obrigatórios só nome e mensagem (antes: nome, e-mail, telefone, empresa, assunto e mensagem). Empresa e assunto
  ficaram opcionais; telefone e tamanho da equipe saíram (o WhatsApp já mostra o número de quem manda).
- Botão grande "Enviar pelo WhatsApp": abre a conversa com a mensagem pronta (nome, empresa, assunto e texto).
  Nada passa pelo site.
- "Prefere e-mail?": campo de e-mail junto do botão "Enviar por e-mail", o único caminho que pede e-mail. Vai pela
  função `/api/contato` e pelo Netlify Forms, como antes (mesma notificação; os campos registrados não mudaram).
- Política de privacidade atualizada com os dois caminhos.

## Céu na cor escolhida (27/11/2026)

Pedido: "na mudança de cor... muda também o fundo das estrelas, atualmente tá azul... não pode ser muito visível,
tem que ser mais escondidinho, um pouco mais escuro".

- As nuvens do céu (imagem `nebulosa*.webp`, pintada em azul) são recoloridas no 3D com a cor da barra.
- Mais escuras que o azul: a luz fraca some (fica só o miolo das nuvens) e cada cor tem um teto de brilho, para
  o amarelo e o verde não acenderem o céu e o vermelho e o magenta não chamarem o olho.
- A poeira de estrelas ganhou um toque da cor.
- Pendente: as imagens de espera (`poster*.webp`) ainda mostram o céu azul; refazer com `scripts/poster.mjs`
  quando a cor final for escolhida.

## Serviços com ilustrações próprias (27/11/2026)

Pedido: "tem que arrumar os serviços, as cores estão distintas e feias, se quiser, pode mudar também".

- Causa: as seis fotos (escritórios gerados por IA) tinham cada uma a sua cor (néon vermelho, robô azul, ícones
  coloridos, pôr do sol laranja), e o vermelho delas não seguia a barra de cor.
- Trocadas por ilustrações em SVG no próprio `index.html`, uma por serviço, mostrando o que o cliente recebe:
  a página no computador e no celular, o sistema de pedidos, o fluxo formulário → IA → planilha/documento/equipe,
  o painel com indicadores, a conversa com o assistente passando para a equipe e a proposta aprovada no celular.
- Mesma paleta para as seis: telas escuras, linhas brancas fracas e um destaque na cor da marca (`.il-*` no
  `style.css`), então mudam junto com a barra. Ao abrir um serviço, as peças sobem em sequência e os fios se
  desenham (só uma vez por abertura; sem isso com movimento reduzido).
- As fotos saíram de `public/img/servicos/` (continuam no histórico do git).

## Nome: sempre Launch Dev (27/11/2026)

Já existe outra empresa chamada Launch, então o nome escrito é sempre "Launch Dev": título, metadados, cabeçalho, rodapé, slogan, FAQ, mensagens do WhatsApp e comentários. O slogan usa espaço que não quebra ("Launch&nbsp;Dev") e o título do banner baixou o mínimo para 2,5rem, para "Launch Dev." caber inteiro numa linha em 320 px. A imagem de compartilhamento (`public/img/og-image.jpg`) voltou a ser a LAUNCH DEV que estava no git, e `design/logo-escrita-dev.png` voltou como logo escrita oficial.
