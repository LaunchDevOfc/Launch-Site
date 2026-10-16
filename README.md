# Launch — site

Landing page da Launch: **HTML + Tailwind CSS v4 + DaisyUI 5 + GSAP**, montada com **Vite**.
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
| `src/style.css`  | Cores (temas do DaisyUI) e estilos. O Tailwind gera só as classes usadas no `index.html` e no `src/main.js`. |
| `src/main.js`    | Comportamento: menu, rolagem suave (Lenis), animações (GSAP), partículas, formulário. |
| `src/icons.js`   | Ícones. No HTML, `<i data-lucide="nome"></i>` vira o SVG. |
| `public/`        | Arquivos servidos como estão: imagens, favicon, `robots.txt`, `sitemap.xml`. Use caminho absoluto (`/img/...`). |
| `public/__forms.html` | Molde do formulário de contato para o Netlify Forms (campos, ordem e títulos do e-mail). |
| `docs/`          | Briefing do site e design system. |
| `design/`        | Originais da marca e das ilustrações. Não vão para o site. |

## SEO

- Domínio definitivo `https://launch.net.br/` no canonical, Open Graph e JSON-LD (`index.html`),
  no `public/robots.txt` e no `public/sitemap.xml`.
- Ao mudar o conteúdo da página, atualize o `<lastmod>` de `public/sitemap.xml`.

## Publicar

O `netlify.toml` roda `npm run build` e publica `dist/`.

## Formulário de contato (Netlify Forms)

O formulário `launch-contact` é registrado pelo molde `public/__forms.html` e enviado pelo `src/main.js`.
No `npm run dev` ele não envia: o Netlify Forms só existe no site publicado no Netlify.

O e-mail de notificação chega assim:

- **Assunto:** `Novo contato pelo site: Nome (Empresa) - Interesse`
- **Campos, nesta ordem:** Nome, Empresa, E-mail, WhatsApp / Telefone, Interesse, Tamanho da equipe, Mensagem
- **Responder:** vai direto para o e-mail do cliente

No painel do Netlify:

1. **Forms → Enable form detection** precisa estar ativo.
2. **Forms → Submission notifications → Add notification → Email notification**: escolha o formulário
   `launch-contact` (ou "Any form") e o e-mail da equipe.

O Netlify filtra spam (Akismet) e descarta envios que preenchem o campo-armadilha `bot-field`.
Se um contato esperado não chegou, confira **Forms → launch-contact → Spam submissions**.

Para mudar um campo, altere o `index.html`, o `src/main.js` (função `dadosDoEnvio`) e o `public/__forms.html` juntos.
