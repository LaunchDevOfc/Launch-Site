// Recebe o formulário de contato do site, aplica as regras de segurança e repassa ao Netlify Forms,
// que guarda o envio e manda o e-mail de notificação como antes.
//
// O navegador nunca envia direto ao Netlify Forms: o formulário registrado lá tem um nome secreto
// (variável CONTATO_FORM_NAME no painel da Netlify, fora do repositório), então só esta função
// consegue enviar. Assim ninguém pula as regras abaixo, que rodam no servidor:
// - campos obrigatórios, formato e tamanho conferidos de novo (a validação do navegador dá para burlar).
//   Desde 27/11/2026 só nome, e-mail e mensagem são obrigatórios; empresa e assunto são opcionais, e
//   telefone e tamanho da equipe saíram do formulário (continuam aceitos, vazios, para o Netlify Forms
//   seguir com os mesmos campos e a mesma notificação).
// - campo-armadilha "bot-field" preenchido: responde OK e descarta
// - o mesmo e-mail (ou o mesmo telefone, se vier) só envia de novo 3 minutos depois do último envio.
//   A trava fica no Netlify Blobs, guardando só um hash do e-mail e do telefone.

import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const INTERVALO_MS = 3 * 60 * 1000;

// Campos na ordem do e-mail de notificação, com o tamanho máximo aceito.
const LIMITES = {
  name: 100,
  email: 160,
  phone: 20,
  company: 120,
  teamSize: 20,
  teamSizeLabel: 60,
  subjectId: 60,
  subject: 120,
  message: 3000,
};
const CAMPOS = Object.keys(LIMITES);
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const config = { path: '/api/contato', method: 'POST' };

export default async (req, context) => {
  const nomeDoFormulario = process.env.CONTATO_FORM_NAME;
  if (!nomeDoFormulario) {
    console.error('Falta a variável CONTATO_FORM_NAME no painel da Netlify.');
    return responder(500, 'indisponivel');
  }

  const corpo = await req.text();
  if (corpo.length > 20000) return responder(413, 'invalido');
  const recebido = new URLSearchParams(corpo);

  // Robô que preencheu o campo-armadilha: finge que deu certo e não envia nada.
  if (recebido.get('bot-field')) return responder(200);

  const dados = {};
  for (const campo of CAMPOS) dados[campo] = recebido.get(campo) ?? '';
  if (!valido(dados)) return responder(400, 'invalido');

  const trava = getStore({ name: 'trava-formulario-contato', consistency: 'strong' });
  const chaves = [hash('email', dados.email.trim().toLowerCase())];
  if (normalizarTelefone(dados.phone)) chaves.push(hash('telefone', normalizarTelefone(dados.phone)));
  const agora = Date.now();
  const reservadas = [];
  for (const chave of chaves) {
    if (!(await reservar(trava, chave, agora))) {
      await liberar(trava, reservadas);
      return responder(429, 'aguarde');
    }
    reservadas.push(chave);
  }

  try {
    const envio = await fetch(new URL('/', context.site.url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...dadosDoVisitante(req, context) },
      body: new URLSearchParams({ 'form-name': nomeDoFormulario, ...dados }).toString(),
    });
    if (!envio.ok) throw new Error(`Netlify Forms respondeu ${envio.status}`);
  } catch (erro) {
    // Não chegou ao Netlify Forms: libera a trava para a pessoa poder tentar de novo.
    console.error('Falha ao repassar o contato ao Netlify Forms:', erro.message);
    await liberar(trava, reservadas);
    return responder(502, 'falha');
  }

  return responder(200);
};

// O filtro de spam do Netlify Forms (Akismet) julga quem envia. Sem isto, ele veria o servidor
// desta função (IP de data center, navegador "node") e marcaria contatos normais como spam.
// Por isso o repasse leva os dados de quem preencheu o formulário.
function dadosDoVisitante(req, context) {
  const cabecalhos = {
    'User-Agent': req.headers.get('user-agent'),
    'Accept-Language': req.headers.get('accept-language'),
    'Referer': req.headers.get('referer') || new URL('/', context.site.url).href,
    'X-Forwarded-For': context.ip,
  };
  return Object.fromEntries(Object.entries(cabecalhos).filter(([, valor]) => valor));
}

function responder(status, erro) {
  return Response.json(erro ? { ok: false, erro } : { ok: true }, { status });
}

function valido(dados) {
  if (CAMPOS.some((campo) => dados[campo].length > LIMITES[campo])) return false;
  // Telefone é opcional: vazio passa; preenchido, precisa ter de 8 a 15 dígitos.
  const digitos = normalizarTelefone(dados.phone);
  return Boolean(dados.name.trim())
    && EMAIL_VALIDO.test(dados.email.trim())
    && (digitos.length === 0 || (digitos.length >= 8 && digitos.length <= 15))
    && dados.message.trim().length >= 10;
}

// Só os dígitos, sem o 55 do Brasil na frente (a máscara do site faz o mesmo).
function normalizarTelefone(telefone) {
  const digitos = telefone.replace(/\D/g, '');
  return digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos;
}

function hash(tipo, valor) {
  return createHash('sha256').update(`${tipo}:${valor}`).digest('hex');
}

// Marca a chave com o horário do envio, se o último envio dela foi há mais de 3 minutos.
// A gravação é condicional: com vários envios ao mesmo tempo, só um consegue a vaga.
async function reservar(trava, chave, agora) {
  const atual = await trava.getWithMetadata(chave, { type: 'json' });
  if (atual && agora - atual.data.enviadoEm < INTERVALO_MS) return false;
  const condicao = atual ? { onlyIfMatch: atual.etag } : { onlyIfNew: true };
  const { modified } = await trava.setJSON(chave, { enviadoEm: agora }, condicao);
  return modified;
}

async function liberar(trava, chaves) {
  await Promise.all(chaves.map((chave) => trava.delete(chave).catch(() => {})));
}
