# Launch — versão em HTML estático (padrão landing-kit)

Versão do site da Launch feita no padrão do landing-kit: **HTML estático + Tailwind v4 + DaisyUI 5 + GSAP**, sem React.
O site React continua na raiz deste repositório; esta pasta é independente.

## Ver no navegador

A pasta já vem pronta (CSS e ícones gerados). Basta servir os arquivos:

```bash
npx serve landing-kit
```

## Editar

O código-fonte é `index.html`, `src/input.css` e `js/main.js`. O CSS (`assets/css/style.css`) e os ícones
(`js/icons.js`) são **gerados** pelos scripts do landing-kit:

```bash
# na raiz do landing-kit, com esta pasta em clientes/launch
npm run dev -- clientes/launch     # recompila ao salvar, em http://localhost:5173
npm run build -- clientes/launch   # CSS minificado + ícones
```

O plano de design, o que foi aproveitado do site React e o que ainda falta estão em `BRIEFING.md`.

## Publicar

O formulário envia e-mail pela função `api/contact.js`, então a hospedagem precisa rodar funções:
**Vercel**, com `RESEND_API_KEY`, `CONTACT_TO_EMAIL` e `CONTACT_FROM_EMAIL` configuradas.
Em hospedagem só estática a página funciona, mas o formulário não envia.

## SEO

- Domínio definitivo `https://launch.net.br/` no canonical, Open Graph e JSON-LD.
- `robots.txt` e `sitemap.xml` ficam na raiz (mesma pasta do `index.html`) e são servidos em
  `/robots.txt` e `/sitemap.xml`. Ao mudar o conteúdo da página, atualize o `<lastmod>` do sitemap.
