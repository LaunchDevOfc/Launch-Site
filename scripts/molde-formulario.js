// Gera, no build, o molde do formulário de contato que o Netlify Forms lê no deploy.
//
// O nome do formulário é secreto (variável CONTATO_FORM_NAME no painel da Netlify): sem ele ninguém
// consegue enviar direto ao Netlify Forms e pular as regras de netlify/functions/contato.mjs.
// Por isso o molde não fica em public/ nem no repositório: é criado em dist/formularios/ com o
// próprio nome secreto como nome do arquivo, num endereço que ninguém tem como adivinhar.

import fs from 'node:fs';
import path from 'node:path';

const nome = process.env.CONTATO_FORM_NAME;
const pasta = path.resolve(import.meta.dirname, '..', 'dist', 'formularios');

if (!nome) {
  if (process.env.NETLIFY === 'true') {
    console.error('✗ Falta a variável CONTATO_FORM_NAME no painel da Netlify (Project configuration → Environment variables).');
    console.error('  Sem ela o formulário de contato não funciona, então o deploy foi interrompido.');
    process.exit(1);
  }
  console.warn('⚠ CONTATO_FORM_NAME não definida: molde do formulário não gerado (ele só é necessário no build da Netlify).');
  process.exit(0);
}

if (!/^[a-z0-9-]{32,100}$/.test(nome)) {
  console.error('✗ CONTATO_FORM_NAME precisa ter de 32 a 100 caracteres, só letras minúsculas, números e "-".');
  process.exit(1);
}

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="robots" content="noindex">
  <title>Form blueprint</title>
</head>
<body>
  <!-- Static blueprint for Netlify's deploy-time form detection. -->
  <form name="${nome}" method="POST" data-netlify="true" hidden>
    <input type="hidden" name="form-name" value="${nome}">
    <input type="text" name="name">
    <input type="email" name="email">
    <input type="tel" name="phone">
    <input type="text" name="company">
    <input type="text" name="teamSize">
    <input type="text" name="teamSizeLabel">
    <input type="text" name="subjectId">
    <input type="text" name="subject">
    <textarea name="message"></textarea>
  </form>
</body>
</html>
`;

fs.mkdirSync(pasta, { recursive: true });
fs.writeFileSync(path.join(pasta, `${nome}.html`), html);
console.log('✓ molde do formulário de contato gerado em dist/formularios/');
