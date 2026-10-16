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
assert.equal(graph.filter((item) => item['@type'] === 'Organization').length, 1);
assert.equal(graph.filter((item) => item['@type'] === 'Service').length, 6);
assert.equal(graph.filter((item) => item['@type'] === 'WebSite').length, 1);
const robots = await readFile('dist/robots.txt', 'utf8');
assert.match(robots, /Sitemap: https:\/\/launch\.net\.br\/sitemap\.xml/);
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
assert.equal((sitemap.match(/<loc>/g) || []).length, 1);
console.log('SEO: título, âncoras, imagens, schemas, robots.txt e sitemap.xml validados.');
