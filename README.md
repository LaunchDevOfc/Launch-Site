# Launch Dev — site

Site da Launch Dev: **HTML + CSS próprio (sobre o Tailwind CSS v4) + Lenis**, montado com **Vite**.
Uma página só (`/`), com navegação por âncoras. Plano de design (cores, fonte, sequência das seções) em `docs/briefing.md`.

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
| `index.html`     | Todo o conteúdo da página, a logo em SVG (`#marca` e `#logo-escrita`) e os desenhos dos serviços. No topo, `window.SITE` guarda WhatsApp, Instagram e LinkedIn. |
| `src/style.css`  | Cores (tokens no topo do arquivo) e estilos. Animações de fundo e a decolagem do banner são só CSS. |
| `src/main.js`    | Comportamento: menu, rolagem suave (Lenis), serviços, animações ao aparecer, FAQ e formulário. |
| `src/icons.js`   | Ícones. No HTML, `<i data-lucide="nome"></i>` vira o SVG. |
| `public/`        | Arquivos servidos como estão: fonte (`fonts/archivo-var.woff2`, licença OFL), favicon, imagens, `robots.txt`, `sitemap.xml`. Use caminho absoluto (`/img/...`). |
| `netlify/functions/contato.mjs` | Função que recebe o formulário de contato, aplica as regras de segurança e repassa ao Netlify Forms. |
| `scripts/molde-formulario.js` | Gera no build o molde do formulário secreto do Netlify Forms (campos e ordem do e-mail). |
| `docs/`          | Briefing do site (`briefing.md`). |
| `design/`        | Originais da marca e das ilustrações. Não vão para o site. |

## SEO

- Domínio definitivo `https://launch.net.br/` no canonical, Open Graph e JSON-LD (`index.html`),
  no `public/robots.txt` e no `public/sitemap.xml`.
- Ao mudar o conteúdo da página, atualize o `<lastmod>` de `public/sitemap.xml`.

## Publicar

O `netlify.toml` roda `npm run build` e publica `dist/`.

## Formulário de contato (função + Netlify Forms)

O `src/main.js` (função `dadosDoEnvio`) envia o formulário para a função `/api/contato`
(`netlify/functions/contato.mjs`). Ela confere as regras de segurança no servidor e repassa ao Netlify Forms,
que guarda o envio e manda o e-mail. São os mesmos campos do site React que já funcionava: `name`, `email`,
`phone`, `company`, `teamSize`, `teamSizeLabel`, `subjectId`, `subject` (texto do assunto) e `message`.
No `npm run dev` ele não envia: a função e o Netlify Forms só existem no site publicado no Netlify.

Regras da função (rodam no servidor; não dá para alterar pelo navegador):

- campos obrigatórios, formato e tamanho conferidos de novo
- campo-armadilha `bot-field` preenchido: responde OK e descarta
- o mesmo e-mail **ou** o mesmo telefone só envia de novo 3 minutos depois do último envio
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
