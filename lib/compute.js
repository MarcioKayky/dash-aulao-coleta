'use strict';
// Mesmas regras do dashboard do Claude: so contagens, nunca e-mail nem telefone na saida.

const UFS = {};
const add = (a, b, u) => { for (let d = a; d <= b; d++) UFS[d] = u; };
add(11, 19, 'SP'); [21, 22, 24].forEach((d) => { UFS[d] = 'RJ'; }); [27, 28].forEach((d) => { UFS[d] = 'ES'; });
add(31, 35, 'MG'); [37, 38].forEach((d) => { UFS[d] = 'MG'; }); add(41, 46, 'PR'); add(47, 49, 'SC');
[51, 53, 54, 55].forEach((d) => { UFS[d] = 'RS'; }); UFS[61] = 'DF'; [62, 64].forEach((d) => { UFS[d] = 'GO'; });
UFS[63] = 'TO'; [65, 66].forEach((d) => { UFS[d] = 'MT'; }); UFS[67] = 'MS'; UFS[68] = 'AC'; UFS[69] = 'RO';
[71, 73, 74, 75, 77].forEach((d) => { UFS[d] = 'BA'; }); UFS[79] = 'SE'; [81, 87].forEach((d) => { UFS[d] = 'PE'; });
UFS[82] = 'AL'; UFS[83] = 'PB'; UFS[84] = 'RN'; [85, 88].forEach((d) => { UFS[d] = 'CE'; });
[86, 89].forEach((d) => { UFS[d] = 'PI'; }); [91, 93, 94].forEach((d) => { UFS[d] = 'PA'; });
[92, 97].forEach((d) => { UFS[d] = 'AM'; }); UFS[95] = 'RR'; UFS[96] = 'AP'; [98, 99].forEach((d) => { UFS[d] = 'MA'; });

const TYPOS = ['gmial.com', 'gamil.com', 'gmai.com', 'gmail.co', 'gmail.con', 'gnail.com', 'hotmial.com', 'hotmal.com', 'hotmail.con', 'outlok.com', 'yaho.com', 'yahoo.con'];

function norm(t) {
  let d = String(t || '').replace(/\D/g, '');
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  return d;
}

function dia(t) {
  t = String(t || '').trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) {
    // a planilha entrega mês/dia/ano; só trata como dia/mês quando o primeiro número passa de 12
    const a = Number(m[1]), b = Number(m[2]);
    const mo = a > 12 ? b : a, dd = a > 12 ? a : b;
    return m[3] + '-' + String(mo).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
  }
  // A automação grava dia/mês e a planilha lê como mês/dia, guardando um número de série:
  // o dia do número é o mês real e o mês do número é o dia real.
  if (/^\d{4,5}$/.test(t)) {
    const x = new Date(Date.UTC(1899, 11, 30) + Number(t) * 864e5);
    return x.getUTCFullYear() + '-' + String(x.getUTCDate()).padStart(2, '0') + '-' + String(x.getUTCMonth() + 1).padStart(2, '0');
  }
  return '';
}

// rows: [{ 'data de cadastro', nome, email, telefone, utm_source, utm_campaign }]
function analyse(rows) {
  const seenE = new Set();
  const seenP = new Set();
  return rows.map((r) => {
    const d = norm(r.telefone);
    const ddd = d.length >= 10 ? UFS[+d.slice(0, 2)] : undefined;
    const telOk = (d.length === 10 || d.length === 11) && !!ddd && (d.length === 11 ? d[2] === '9' : /[2-5]/.test(d[2]));
    const em = String(r.email || '').trim().toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) && !TYPOS.includes(em.split('@')[1]);
    const nome = String(r.nome || '').trim();
    const nomeOk = nome.split(/\s+/).filter(Boolean).length >= 2 && /^[\p{L}\p{M}'. -]+$/u.test(nome);
    const dup = (!!em && seenE.has(em)) || (telOk && seenP.has(d));
    if (em) seenE.add(em);
    if (telOk) seenP.add(d);
    return {
      uf: ddd || 'Sem DDD válido', telOk, emailOk, nomeOk, dup,
      ok: telOk && emailOk && nomeOk && !dup,
      dia: dia(r['data de cadastro']),
      canal: String(r.utm_source || '').trim(),
      campanha: String(r.utm_campaign || '').trim(),
    };
  });
}

function top(a, k) {
  const m = new Map();
  a.forEach((r) => { if (r[k]) m.set(r[k], (m.get(r[k]) || 0) + 1); });
  return [...m].map(([nome, inscritos]) => ({ nome, inscritos })).sort((x, y) => y.inscritos - x.inscritos).slice(0, 10);
}

function compute(rows, jedu) {
  const a = analyse(rows);
  const n = a.length;
  const pagos = jedu.vendas.filter((r) => r.tipo === 'Categoria').reduce((s, r) => s + (+r.pagos || 0), 0);
  const ok = a.filter((r) => r.ok).length;
  const ufs = new Map();
  a.forEach((r) => ufs.set(r.uf, (ufs.get(r.uf) || 0) + 1));
  const porDia = new Map();
  a.forEach((r) => { if (r.dia) porDia.set(r.dia, (porDia.get(r.dia) || 0) + 1); });
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  return {
    gerado_em: new Date().toISOString(),
    inscritos: n,
    pagos,
    processando: jedu.vendas.filter((r) => r.tipo === 'Categoria').reduce((s, r) => s + (+r.processando || 0), 0),
    conversao: n ? pagos / n : 0,
    inscritos_hoje: porDia.get(hoje) || 0,
    sem_problema: ok,
    sem_problema_pct: n ? ok / n : 0,
    qualidade: [
      { item: 'Telefone inválido', qtd: a.filter((r) => !r.telOk).length },
      { item: 'E-mail inválido', qtd: a.filter((r) => !r.emailOk).length },
      { item: 'Nome com problema', qtd: a.filter((r) => !r.nomeOk).length },
      { item: 'Cadastro duplicado', qtd: a.filter((r) => r.dup).length },
    ],
    estados: [...ufs].map(([uf, inscritos]) => ({ uf, inscritos }))
      .sort((x, y) => (x.uf === 'Sem DDD válido') - (y.uf === 'Sem DDD válido') || y.inscritos - x.inscritos),
    por_dia: [...porDia].map(([d, inscritos]) => ({ dia: d, inscritos })).sort((x, y) => (x.dia < y.dia ? -1 : 1)),
    canais: top(a, 'canal'),
    campanhas: top(a, 'campanha'),
    tem_data_ou_utm: a.some((r) => r.dia || r.canal || r.campanha),
    faturamento: {
      pago: Math.round(jedu.vendas.reduce((s, r) => s + (+r.fat_pago || 0), 0) * 100) / 100,
      processando: Math.round(jedu.vendas.reduce((s, r) => s + (+r.fat_processando || 0), 0) * 100) / 100,
    },
    jedu,
  };
}

module.exports = { compute, analyse };
