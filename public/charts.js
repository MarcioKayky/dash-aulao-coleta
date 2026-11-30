(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var nf = new Intl.NumberFormat('pt-BR');
  var pf2 = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var ACC = 'var(--ac-accent)';
  var SOFT = 'var(--ac-soft)';
  var BLUE = 'var(--ac-blue)';

  function se(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function h(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function width(box, min) { return Math.max(min || 200, box.clientWidth || 300); }
  function tooltip(box) {
    var t = h('div', { class: 'ac-tip' });
    t.style.display = 'none';
    box.appendChild(t);
    return function on(el, txt) {
      el.addEventListener('mousemove', function (ev) {
        var b = box.getBoundingClientRect();
        t.style.display = 'block';
        t.textContent = txt;
        t.style.left = Math.max(0, Math.min(box.clientWidth - t.offsetWidth, ev.clientX - b.left + 10)) + 'px';
        t.style.top = (ev.clientY - b.top + 12) + 'px';
      });
      el.addEventListener('mouseleave', function () { t.style.display = 'none'; });
    };
  }
  function txt(x, y, s, o) {
    o = o || {};
    var t = se('text', { x: x, y: y, 'text-anchor': o.anchor || 'start', 'font-size': o.size || 12 }, s);
    t.style.fill = o.fill || 'var(--color-fg)';
    if (o.weight) t.style.fontWeight = o.weight;
    if (o.serif) t.style.fontFamily = 'var(--font-anthropic-serif, Georgia, serif)';
    return t;
  }
  function empty(box, msg) { box.replaceChildren(h('p', { class: 'ac-note' }, msg || 'Sem dados.')); }

  // Barras horizontais: rows [{lab, val}]
  function hbar(box, rows, lab, val, aria, color, fmt) {
    fmt = fmt || nf;
    box.replaceChildren();
    if (!rows.length) return empty(box);
    var w = width(box), rh = 28;
    var lw = Math.min(w * 0.45, Math.max.apply(null, rows.map(function (r) { return String(r[lab]).length; })) * 6.6 + 24);
    var mx = Math.max.apply(null, rows.map(function (r) { return +r[val]; }).concat([1]));
    var span = Math.max(10, w - lw - 56);
    var svg = se('svg', { width: w, height: rows.length * rh, role: 'img', 'aria-label': aria });
    var on = null;
    rows.forEach(function (r, i) {
      var g = se('g', { transform: 'translate(0,' + (i * rh) + ')' });
      var name = String(r[lab]), max = Math.floor((lw - 8) / 6.6);
      var bw = Math.max(2, span * (+r[val]) / mx);
      var bg = se('rect', { x: lw, y: 5, height: rh - 10, rx: 4, width: span });
      bg.style.fill = 'var(--color-border-line)'; bg.style.opacity = '0.45';
      var b = se('rect', { x: lw, y: 5, height: rh - 10, rx: 4, width: bw });
      b.style.fill = color || ACC;
      g.append(bg, txt(lw - 8, rh / 2 + 4, name.length > max ? name.slice(0, max - 1) + '…' : name, { anchor: 'end', fill: 'var(--cds-text-secondary)' }), b,
        txt(lw + bw + 6, rh / 2 + 4, fmt.format(r[val]), { weight: 500 }));
      svg.appendChild(g);
      g._tip = name + ': ' + fmt.format(r[val]);
    });
    box.appendChild(svg);
    on = tooltip(box);
    Array.prototype.forEach.call(svg.children, function (g) { on(g, g._tip); });
  }

  // Mapa de quadrados do Brasil (cartograma): rows [{uf, inscritos}]
  var POS = { RR: [1, 0], AP: [3, 0], AM: [0, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1], AC: [0, 2], RO: [1, 2], TO: [2, 2], PI: [3, 2], PE: [4, 2], PB: [5, 2], MT: [1, 3], GO: [2, 3], BA: [3, 3], AL: [4, 3], SE: [5, 3], MS: [1, 4], DF: [2, 4], MG: [3, 4], ES: [4, 4], PR: [1, 5], SP: [2, 5], RJ: [3, 5], SC: [2, 6], RS: [2, 7] };
  function tiles(box, rows, aria) {
    box.replaceChildren();
    if (!rows.length) return empty(box);
    var map = {}, sem = 0;
    rows.forEach(function (r) { if (POS[r.uf]) map[r.uf] = +r.inscritos; else sem += +r.inscritos; });
    var mx = Math.max.apply(null, Object.keys(map).map(function (k) { return map[k]; }).concat([1]));
    var gap = 4, cell = Math.max(34, Math.min(62, Math.floor((width(box, 220) - gap * 5) / 6)));
    var svg = se('svg', { width: cell * 6 + gap * 5, height: cell * 8 + gap * 7, role: 'img', 'aria-label': aria });
    Object.keys(POS).forEach(function (uf) {
      var v = map[uf] || 0, t = v ? Math.sqrt(v / mx) : 0;
      var x = POS[uf][0] * (cell + gap), y = POS[uf][1] * (cell + gap);
      var g = se('g', { transform: 'translate(' + x + ',' + y + ')' });
      var r = se('rect', { width: cell, height: cell, rx: 6 });
      r.style.fill = v ? BLUE : 'var(--color-border-line)';
      r.style.fillOpacity = v ? String(0.14 + 0.86 * t) : '0.35';
      var light = t > 0.72;
      g.append(r, txt(cell / 2, cell / 2 - 2, uf, { anchor: 'middle', weight: 600, fill: light ? '#fff' : 'var(--color-fg)' }),
        txt(cell / 2, cell / 2 + 12, v ? nf.format(v) : '–', { anchor: 'middle', size: 11, fill: light ? '#fff' : 'var(--cds-text-secondary)' }));
      g._tip = uf + ': ' + nf.format(v);
      svg.appendChild(g);
    });
    box.appendChild(svg);
    var on = tooltip(box);
    Array.prototype.forEach.call(svg.children, function (g) { on(g, g._tip); });
    if (sem) box.appendChild(h('p', { class: 'ac-note' }, 'Sem DDD válido: ' + nf.format(sem)));
  }

  // Rosca: pct de 0 a 1
  function donut(box, pct, big, caption, aria) {
    box.replaceChildren();
    var s = 168, r = 68, c = 2 * Math.PI * r;
    var svg = se('svg', { width: s, height: s, viewBox: '0 0 ' + s + ' ' + s, role: 'img', 'aria-label': aria });
    var bg = se('circle', { cx: s / 2, cy: s / 2, r: r, fill: 'none', 'stroke-width': 20 });
    bg.style.stroke = 'var(--color-border-line)';
    var fg = se('circle', { cx: s / 2, cy: s / 2, r: r, fill: 'none', 'stroke-width': 20, 'stroke-linecap': 'round', 'stroke-dasharray': (c * pct) + ' ' + c, transform: 'rotate(-90 ' + s / 2 + ' ' + s / 2 + ')' });
    fg.style.stroke = ACC;
    svg.append(bg, fg, txt(s / 2, s / 2 + 6, big, { anchor: 'middle', size: 28, serif: true }), txt(s / 2, s / 2 + 26, caption, { anchor: 'middle', size: 11, fill: 'var(--cds-text-secondary)' }));
    box.appendChild(svg);
  }

  // Funil: steps [{label, value, soft}]
  function funil(box, steps, aria) {
    box.replaceChildren();
    if (!steps.length) return empty(box);
    var w = width(box), rh = 56, mx = Math.max(steps[0].value, 1), span = Math.max(40, w - 24);
    var svg = se('svg', { width: w, height: steps.length * rh, role: 'img', 'aria-label': aria });
    steps.forEach(function (s, i) {
      var g = se('g', { transform: 'translate(0,' + (i * rh) + ')' });
      var bw = Math.max(5, span * s.value / mx);
      var b = se('rect', { x: 0, y: 22, width: bw, height: 24, rx: 6 });
      b.style.fill = s.soft ? SOFT : (i === 0 ? BLUE : ACC);
      var pctTxt = i && !s.soft ? ' · ' + pf2.format(s.value / mx) : '';
      var inside = bw > span - 90, lbl = nf.format(s.value) + pctTxt;
      g.append(txt(0, 14, s.label, { fill: 'var(--cds-text-secondary)' }), b,
        inside ? txt(bw - 10, 39, lbl, { weight: 600, anchor: 'end', fill: '#fff' }) : txt(bw + 8, 39, lbl, { weight: 600 }));
      svg.appendChild(g);
    });
    box.appendChild(svg);
  }

  // Barras empilhadas por produto: rows [{produto, pagos, processando, cancelados}]
  function vendas(box, rows, aria) {
    box.replaceChildren();
    if (!rows.length) return empty(box);
    var w = width(box), rh = 44, mx = 1;
    rows.forEach(function (r) { mx = Math.max(mx, (+r.pagos || 0) + (+r.processando || 0)); });
    var span = Math.max(40, w - 110);
    var svg = se('svg', { width: w, height: rows.length * rh, role: 'img', 'aria-label': aria });
    rows.forEach(function (r, i) {
      var p = +r.pagos || 0, q = +r.processando || 0;
      var g = se('g', { transform: 'translate(0,' + (i * rh) + ')' });
      var pw = p ? Math.max(4, span * p / mx) : 0, qw = q ? Math.max(4, span * q / mx) : 0;
      var track = se('rect', { x: 0, y: 20, width: span, height: 16, rx: 4 });
      track.style.fill = 'var(--color-border-line)'; track.style.opacity = '0.4';
      g.append(txt(0, 13, r.produto, { fill: 'var(--cds-text-secondary)' }), track);
      if (pw) { var a = se('rect', { x: 0, y: 20, width: pw, height: 16, rx: 4 }); a.style.fill = ACC; g.appendChild(a); }
      if (qw) { var b = se('rect', { x: pw, y: 20, width: qw, height: 16, rx: 4 }); b.style.fill = SOFT; g.appendChild(b); }
      g.appendChild(txt(span + 10, 33, nf.format(p) + (q ? ' + ' + nf.format(q) : ''), { weight: 600 }));
      g._tip = r.produto + ': ' + nf.format(p) + ' pagos' + (r.processando != null ? ', ' + nf.format(q) + ' processando' : '') + (r.cancelados != null ? ', ' + nf.format(r.cancelados) + ' cancelados' : '');
      svg.appendChild(g);
    });
    box.appendChild(svg);
    var on = tooltip(box);
    Array.prototype.forEach.call(svg.children, function (g) { on(g, g._tip); });
  }

  window.AC = { hbar: hbar, tiles: tiles, donut: donut, funil: funil, vendas: vendas, nf: nf };
})();
