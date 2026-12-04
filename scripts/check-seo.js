// Confere o site gerado em dist/. Rode depois do npm run build.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const html = await readFile('dist/index.html', 'utf8');
assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
assert.equal((html.match(/<main[\s>]/g) || []).length, 1);
assert.match(html, /<html lang="pt-BR">/);
assert.match(html, /<meta name="description"/);
assert.match(html, /<link rel="canonical" href="https:\/\/launch\.net\.br\/">/);
assert.match(html, /<meta property="og:url" content="https:\/\/launch\.net\.br\/">/);
assert.doesNotMatch(html, /href="#"/);
assert.doesNotMatch(html, /noindex/);
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(ids.length, new Set(ids).size, 'IDs duplicados');
for (const match of html.matchAll(/href="#([^"]+)"/g)) assert(ids.includes(match[1]), `Âncora ausente: ${match[1]}`);
for (const match of html.matchAll(/<img[^>]*\ssrc="\/([^"]+)"/g)) await access(`dist/${match[1]}`);
const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const tipos = (item) => [].concat(item['@type']);
assert.equal(graph.filter((item) => tipos(item).includes('Organization')).length, 1);
// SEO local: a cidade no título, na descrição e nos dados da empresa.
assert.match(html, /<title>[^<]*Patrocínio-MG[^<]*<\/title>/);
assert.match(html, /<meta name="description" content="[^"]*Patrocínio-MG/);
const empresa = graph.find((item) => tipos(item).includes('Organization'));
assert.equal(empresa.address.addressLocality, 'Patrocínio');
assert.equal(graph.filter((item) => item['@type'] === 'Service').length, 6);
assert.equal(graph.filter((item) => item['@type'] === 'WebSite').length, 1);
const robots = await readFile('dist/robots.txt', 'utf8');
assert.match(robots, /Sitemap: https:\/\/launch\.net\.br\/sitemap\.xml/);
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
assert.equal((sitemap.match(/<loc>/g) || []).length, 2);
assert.match(sitemap, /<loc>https:\/\/launch\.net\.br\/privacidade\/<\/loc>/);
// GEO: dados para assistentes de IA.
const faqPage = graph.find((item) => item['@type'] === 'FAQPage');
assert(faqPage, 'Falta o FAQPage no JSON-LD');
assert.equal(faqPage.mainEntity.length, (html.match(/<details class="faq-item"/g) || []).length, 'FAQPage diferente das perguntas da página');
assert.equal(graph.filter((item) => item['@type'] === 'WebPage').length, 1);
await access('dist/img/logo-launch-dev.png');
const llms = await readFile('dist/llms.txt', 'utf8');
assert.match(llms, /^# Launch Dev/);
assert.doesNotMatch(html, /data-cor/, 'Sobrou a barra de cores provisória');
// Política de privacidade.
const privacidade = await readFile('dist/privacidade/index.html', 'utf8');
assert.match(privacidade, /<link rel="canonical" href="https:\/\/launch\.net\.br\/privacidade\/">/);
JSON.parse(privacidade.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const idsPriv = [...privacidade.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(idsPriv.length, new Set(idsPriv).size, 'IDs duplicados na política');
for (const match of privacidade.matchAll(/href="#([^"]+)"/g)) assert(idsPriv.includes(match[1]), `Âncora ausente na política: ${match[1]}`);
console.log('SEO: título, âncoras, imagens, schemas (com FAQPage), robots.txt, sitemap.xml, llms.txt e política de privacidade validados.');
