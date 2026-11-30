'use strict';
const crypto = require('crypto');
const { compute } = require('../lib/compute');
const jedu = require('../lib/jedu.json');

const SHEET_ID = process.env.SHEET_ID || '1Z6d2yYPYD7N895XW1SOOLl0GLsqC-dgWZJLYElygsLA';
const TAB = process.env.SHEET_TAB || 'Lista completa de cadastros';

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Colunas fixas da aba: A data de cadastro | B nome | C email | D telefone | E utm_source | F utm_campaign
function toObjects(matrix) {
  const start = matrix.length && /nome/i.test(String(matrix[0][1] || '')) ? 1 : 0;
  return matrix.slice(start).map((r) => ({
    'data de cadastro': r[0] || '', nome: r[1] || '', email: r[2] || '', telefone: r[3] || '',
    utm_source: r[4] || '', utm_campaign: r[5] || '',
  })).filter((o) => o.nome || o.email || o.telefone);
}

// Modo publico: a planilha precisa estar com "qualquer pessoa com o link" como leitor.
async function readPublic() {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(TAB)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Planilha não acessível no modo público (HTTP ' + res.status + '). Compartilhe como leitor ou use GOOGLE_SERVICE_ACCOUNT_JSON.');
  return toObjects(parseCsv(await res.text()));
}

// Modo conta de servico: GOOGLE_SERVICE_ACCOUNT_JSON + planilha compartilhada com o e-mail da conta.
async function readServiceAccount() {
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  });
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  const tk = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig }),
  });
  if (!tk.ok) throw new Error('Falha ao autenticar a conta de serviço (HTTP ' + tk.status + ').');
  const { access_token } = await tk.json();
  const range = encodeURIComponent(`'${TAB}'!A1:F20000`);
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${range}`, { headers: { authorization: 'Bearer ' + access_token } });
  if (!res.ok) throw new Error('Falha ao ler a planilha (HTTP ' + res.status + ').');
  const { values = [] } = await res.json();
  return toObjects(values);
}

module.exports = async (req, res) => {
  try {
    const rows = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ? await readServiceAccount() : await readPublic();
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json(compute(rows, jedu));
  } catch (e) {
    res.status(502).json({ erro: String(e.message || e) });
  }
};
