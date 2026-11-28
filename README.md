# Launch Dev — site

Site da Launch Dev: **HTML + CSS + Three.js** (um mundo 3D no espaço atrás da página), montado com **Vite**.
Uma página só (`/`), com navegação por âncoras.

## Rodar

```bash
npm install
npm run dev        # abre em http://localhost:5173 e recarrega ao salvar
npm run build      # gera dist/, que é o que vai para o ar
npm run preview    # serve o dist/ para conferir o build
npm run check:seo  # confere o dist/ (rode depois do build)
```

## Onde editar

| Arquivo / pasta  | O que tem |
| ---------------- | --------- |
| `index.html`     | Todo o conteúdo da página. No topo, `window.SITE` guarda WhatsApp, Instagram e LinkedIn. |
| `privacidade/index.html` | A política de privacidade (`/privacidade/`), ligada no rodapé. |
| `src/style.css`  | Cores (azul da marca no `:root`), fontes, imagem de espera do 3D e estilos de todas as seções. |
| `src/main.js`    | Comportamento: menu, serviços, Etapas (linha do tempo da trajetória), antes e depois, FAQ, formulário e carga do 3D. |
| `src/rolagem.js` | Medidas das seções e o progresso de cada capítulo; o texto e o 3D leem os mesmos números. |
| `src/3d/`        | O mundo 3D: `mundo.js` (geografia, câmera e capítulos), `pecas.js` (Terra, Lua, céu, asteroides, satélite, sonda, trajetória, plataforma, foguete com motor, chama) e `decolagem.js` (fumaça, faíscas e clarão). |
| `public/`        | Arquivos servidos como estão: imagens, favicon, `robots.txt`, `sitemap.xml`. Use caminho absoluto (`/img/...`). |
| `netlify/functions/contato.mjs` | Função que recebe o formulário de contato, aplica as regras de segurança e repassa ao Netlify Forms. |
| `scripts/molde-formulario.js` | Gera no build o molde do formulário secreto do Netlify Forms (campos e ordem do e-mail). |
| `scripts/poster.mjs` | Gera as imagens de espera do banner (`public/img/espaco/poster*.webp`): o primeiro quadro do 3D. |
| `docs/`          | Briefing do site e design system. |
| `design/`        | Originais da marca e das ilustrações. Não vão para o site. |

## SEO

- Domínio definitivo `https://launch.net.br/` no canonical, Open Graph e JSON-LD (`index.html`),
  no `public/robots.txt` e no `public/sitemap.xml`.
- Ao mudar o conteúdo da página, atualize o `<lastmod>` de `public/sitemap.xml`.
- JSON-LD no `<head>`: Organization (logo `img/logo-launch-dev.png`, WhatsApp, Instagram, LinkedIn, áreas de
  conhecimento, catálogo dos 6 serviços), WebSite, WebPage, os 6 Service e o FAQPage com as 9 perguntas da página.
  **Se mudar uma pergunta ou resposta do FAQ, mude igual no FAQPage** (o `check:seo` confere a contagem).
- A política de privacidade (`/privacidade/`) tem canonical, Open Graph, WebPage e BreadcrumbList próprios.

### GEO (respostas de assistentes de IA)

- `public/llms.txt`: resumo da Launch Dev em texto (o que é, serviços, etapas, FAQ, contato), lido por ChatGPT,
  Claude, Perplexity e afins. Copia o texto da página: se mudar serviço, etapa ou FAQ, atualize ele também.
  A Netlify serve como UTF-8 (`netlify.toml`).
- `public/robots.txt` libera de forma explícita os robôs de busca e de IA (GPTBot, OAI-SearchBot, ClaudeBot,
  PerplexityBot, Google-Extended...). Só `/api/` fica fora.
- Depois de publicar: enviar o `sitemap.xml` no Google Search Console e no Bing Webmaster Tools (o ChatGPT
  busca pelo índice do Bing).

## Publicar

O `netlify.toml` roda `npm run build` e publica `dist/`.

## Formulário de contato (função + Netlify Forms)

Desde 27/11/2026 o formulário tem dois botões de envio, e só nome e mensagem são obrigatórios:

- **Enviar pelo WhatsApp**: o `src/main.js` (função `textoDoWhatsApp`) monta a mensagem com nome, empresa,
  assunto e texto e abre `wa.me` com ela escrita. Nada passa pelo site nem pelo Netlify.
- **Enviar por e-mail**: o e-mail passa a ser obrigatório, e o `src/main.js` (função `dadosDoEnvio`) envia para a
  função `/api/contato` (`netlify/functions/contato.mjs`). Ela confere as regras de segurança no servidor e repassa
  ao Netlify Forms, que guarda o envio e manda o e-mail para a equipe.

Os campos registrados no Netlify Forms continuam os mesmos do site React: `name`, `email`, `phone`, `company`,
`teamSize`, `teamSizeLabel`, `subjectId`, `subject` (texto do assunto) e `message`. Telefone e tamanho da equipe
saíram da página e chegam vazios; ficaram registrados para não mexer no formulário que tem a notificação ligada.
No `npm run dev` o envio por e-mail não funciona: a função e o Netlify Forms só existem no site publicado no Netlify.

Regras da função (rodam no servidor; não dá para alterar pelo navegador):

- obrigatórios nome, e-mail válido e mensagem (10+ caracteres); empresa, assunto e telefone opcionais;
  formato e tamanho conferidos de novo
- campo-armadilha `bot-field` preenchido: responde OK e descarta
- o mesmo e-mail **ou** o mesmo telefone (se vier) só envia de novo 3 minutos depois do último envio
  (a trava fica no Netlify Blobs, store `trava-formulario-contato`, guardando só um hash dos dados)

O formulário no Netlify Forms tem um **nome secreto**, guardado na variável `CONTATO_FORM_NAME`, e não no código,
porque o repositório é público. Sem esse nome, ninguém consegue enviar direto ao Netlify Forms e pular a trava.
O `scripts/molde-formulario.js` gera no build o molde que registra esse formulário (em `dist/formularios/`).

No painel do Netlify:

1. **Project configuration → Environment variables**: `CONTATO_FORM_NAME` com um valor aleatório
   (32 a 100 caracteres: letras minúsculas, números e `-`). **Não** marque "Contains secret values":
   o molde precisa levar o nome, e o scanner de segredos bloquearia o deploy. Sem a variável, o build falha de propósito.
2. **Forms → Enable form detection** precisa estar ativo.
3. **Forms → Submission notifications → Add notification → Email notification**: escolha o formulário
   com o nome secreto (ou "Any form") e o e-mail da equipe.
4. Não deixe nenhum outro formulário registrado em **Forms** (como o antigo `launch-contact`):
   todo formulário registrado aceita envio direto, sem passar pela trava.

O Netlify filtra spam (Akismet). Se um contato esperado não chegou, confira **Forms → (formulário) → Spam submissions**.

Para mudar um campo, altere juntos o `index.html`, o `src/main.js` (função `dadosDoEnvio`),
a função `netlify/functions/contato.mjs` (`LIMITES`) e o `scripts/molde-formulario.js`.

## O espaço em 3D (Three.js)

Um mundo só (`src/3d/mundo.js`) atrás da página inteira; a rolagem nativa conduz a câmera e a mesma posição da
página monta sempre a mesma cena (rolando para baixo, para cima ou pulando direto).

| Seção | O que acontece |
| --- | --- |
| Banner | Órbita baixa sobre a Terra de noite (o Brasil aceso embaixo), com o sol nascendo atrás da borda e um satélite passando. |
| Serviços | A câmera sobe; a sonda (a carga) espera na partida. |
| Etapas | A seção para; a sonda percorre a trajetória de baliza em baliza e, na sexta etapa, vai direto para o foguete e encaixa no canal do meio do símbolo. Embaixo, a linha do tempo em arco (os pontos levam à etapa). |
| Quem somos | Na plataforma: o braço de serviço sai, as garras abrem, o motor acende e o foguete decola levando a carga, com a Lua ao fundo. |
| Resultados | A câmera viaja até a Lua (sobe atrás do rastro do foguete e vira para ela). A seção para na tela: cada linha vira de "Hoje" para "Com a Launch Dev" e uma leva de pedras entra em órbita, fechando um sexto do anel. |
| Dúvidas | A câmera deixa a Lua e volta para casa: a Terra, escura e com as cidades acesas, cresce. |
| Contato | De frente para o lado noturno da Terra, com o sol escondido atrás dela (um anel de luz). |
| Rodapé | A câmera desce até a borda da Terra e o sol nasce na faixa aberta em cima do rodapé. |

A cor da marca pinta só o que é da Launch Dev (foguete, trajetória, luzes de sinalização); Terra, Lua, céu, fogo e
fumaça têm as cores reais. Carrega na primeira interação (ou 6 s); antes disso, e sem WebGL, fica a **imagem de
espera**: o primeiro quadro do próprio 3D (`public/img/espaco/poster.webp`, 21:9, e `poster-cel.webp`, quadrada),
com altura cheia e os lados cortados como a câmera faz. Por isso a troca para o 3D não muda nada na tela.
**Sempre que o banner do 3D mudar** (câmera, Terra, estrelas, satélite, luz), refaça as duas imagens: com o
`npm run dev` rodando, `node scripts/poster.mjs` (usa o Chrome instalado; `CHROME_PATH` se estiver em outro lugar).
`?sem3d` abre sem o 3D; `?ja3d` carrega na hora; `?poster` mostra só o 3D parado (é o que o script fotografa).

### Imagens da Terra e da Lua (`public/img/espaco/`)

Mapas da NASA, em domínio público (uso livre; o crédito é cortesia):

- `terra-dia*.webp`: Blue Marble com nuvens (NASA Goddard Space Flight Center / Visible Earth).
- `terra-noite*.webp`: só as luzes do Black Marble 2016 (NASA Earth Observatory, dados Suomi NPP VIIRS).
- `terra-noite-brasil*.webp`: as mesmas luzes em resolução cheia (3 km), recortadas na América do Sul
  (longitude -90 a -20, latitude -50 a 10), para o Brasil do banner ficar nítido de perto.
- `lua-cor*.webp` e `lua-relevo.webp`: CGI Moon Kit (NASA Scientific Visualization Studio, dados do Lunar Reconnaissance Orbiter).

As versões `-cel` são menores e carregam no celular. Total baixado com o 3D: ~1,1 MB no computador, ~0,35 MB no celular.

Desempenho: sem MSAA; a nitidez vem de desenhar acima da resolução da tela (1,5x a 2x no computador, até 1,75x
no celular), com um governador que baixa a resolução se os quadros ficarem lentos. Sombra só na plataforma (o
mapa de sombra só é refeito enquanto ela está na tela). O teste de WebGL só roda na hora do 3D (criar um contexto
de teste custava 0,6 s no carregamento do celular). Medido em 25/11/2026: 1,0% de quadros lentos rolando a página
inteira (1,2% com CPU 4× mais lenta). Lighthouse (build local): celular 94/100/100/100, computador 100/100/100/100.

## Cor da marca

Azul (Ciano Plasma), escolhido em 27/11/2026: `--marca: #14d8ff` e `--marca-2: #6dffcf` no `:root` do `style.css`.
O 3D lê `--marca` ao montar o mundo (foguete, trajetória, luzes de sinalização e o brilho fraco das nuvens do céu).
A barra provisória de seis cores saiu. Para trocar a cor um dia: mudar as duas variáveis, refazer as imagens de
espera (`node scripts/poster.mjs`), a logo dos buscadores (`node scripts/logo-png.mjs`) e o símbolo do
`og-image.jpg` e do `apple-touch-icon.png` (o favicon é branco e não muda). Fontes (OFL) em `public/fonts/`.
