# Briefing: Launch (software house)

## 1. O que já existe

Fonte: o site React da Launch (`Projeto Empresa/launch-react`, branch `site-finalizado-v5`).
Todo o texto desta página vem de lá, já aprovado. Nada foi inventado: sem depoimentos,
sem nota do Google, sem números de clientes.

- **Quem é:** uma software house pequena que desenvolve software sob medida para empresas
  que precisam transformar uma operação real em uma solução que funciona.
- **Para quem:** donos e gestores de pequenas e médias empresas que ainda tocam a operação
  em planilhas, controles soltos e tarefas manuais.
- **Trabalho principal da página:** começar uma conversa. O caminho principal é o formulário
  de orçamento (envia e-mail pela função `api/contact.js`); o WhatsApp entra quando houver número.
- **Serviços (6):** Landing Pages, Sistemas Personalizados, Automação Inteligente,
  Dashboards e Gestão, Atendimento com IA, Orçamentos Digitais Personalizados.
- **Processo (6 etapas reais, em ordem):** Primeira conversa → Discussão interna e desenho →
  Alinhamento e contrato → Desenvolvimento → Testes com o cliente → Entrega final e suporte.
- **Identidade:** preto, branco e o vermelho Launch `#D2001C`. Símbolo em SVG (`favicon.svg`)
  e wordmark `img/logo-escrita.webp`. Fontes da marca: Space Grotesk e Inter.

### Contatos

- WhatsApp: +55 34 9717-9799
- Instagram: https://www.instagram.com/launch_ofc/
- LinkedIn: https://www.linkedin.com/in/launch-labs/

### Falta (o build avisa)

- Domínio definitivo: `https://launch.net.br/` (canonical, Open Graph, JSON-LD, `robots.txt` e `sitemap.xml`).
- [PREENCHER] variáveis do e-mail na hospedagem: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`.

## 2. Consulta à skill ui-ux-pro-max

`--design-system "custom software development agency B2B"` (salvo em `src/design-system/`).

- **Aproveitado:** padrão "Hero + Features + CTA" com CTA no hero e no fim; checklist de entrega
  (contraste 4,5:1, foco visível, toque ≥ 44 px, sem emoji como ícone, `prefers-reduced-motion`).
- **Descartado:** azul `#2563EB` + laranja, Plus Jakarta Sans e glassmorphism. É a resposta padrão
  dela para "B2B" e não tem nada da marca. As cores e as fontes vêm da identidade da Launch.

## 3. Plano de design (skill frontend-design)

### Cores

| Nome | HEX | Uso |
|---|---|---|
| Preto Launch | `#09090B` | fundo das seções escuras |
| Grafite | `#161618` | superfícies: cards, painel de serviço, formulário |
| Branco | `#FAFAFA` / `#FFFFFF` | texto nas seções escuras / fundo das seções claras |
| Vermelho Launch | `#D2001C` | só ação e seleção: CTA, item ativo, foco em fundo claro |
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
[BANNER ........ manchas vermelhas + partículas · slogan "Toda ideia precisa de um Launch" ·
                 2 botões em pílula · 3 selos com ícone | símbolo 3D que segue o mouse]
[SERVIÇOS ...... lista de 6 (abas) | painel: imagem, texto, CTA]
[PROCESSO claro  6 cards brancos flutuando, ícone no círculo vermelho, em serpentina com setas;
                 "Ver detalhes" abre o diálogo · card "Tudo começa com uma conversa."]
[RESULTADOS .... texto + CTA | comparador antes/depois]
[QUEM SOMOS ..... "o lançamento": o título "Do rascunho ao lançamento." se compila de caracteres
                 de código; o símbolo da Launch sai da esquerda embaixo, faz um S ao lado do texto
                 e termina no alto à direita apontando para cima, crescendo conforme sobe;
                 tudo pela rolagem (no desktop a seção fica fixa durante o voo)]
[FAQ claro ..... título fixo | 9 perguntas, uma aberta por vez]
[CONTATO ....... promessa + 3 princípios | formulário]
[rodapé]                                  [menu social flutuante: + que abre WhatsApp, Instagram e LinkedIn]
```

### Princípios

1. **A peça memorável é o símbolo da Launch em 3D no hero.** É a única sequência de abertura;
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

O formulário depende da função `api/contact.js`, então a hospedagem precisa rodar funções:
**Vercel** (`npx vercel deploy --prod` dentro de `dist/launch/`), com as variáveis de e-mail
configuradas. Em Netlify Drop ou Hostinger a página funciona, mas o formulário não envia.
