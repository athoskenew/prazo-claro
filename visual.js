/* Figura viva: redesenha a cada cálculo com os números que app.js já calculou. */
(function () {
  'use strict';
  var fig = function (id, inner, box) { var el = document.getElementById(id || 'fig'); if (el) el.innerHTML = '<svg viewBox="0 0 ' + (box || '480 180') + '">' + inner + '</svg>'; };
  var R = function (x, y, w, h, c, r, more) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="' + (r == null ? 6 : Math.min(r, w / 2, h / 2)).toFixed(1) + '" class="' + c + '"' + (more || '') + '/>'; };
  var X = function (x, y, s, c, a) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '"' + (c ? ' class="' + c + '"' : '') + (a ? ' text-anchor="' + a + '"' : '') + '>' + s + '</text>'; };
  var nf = function (n, d) { return n.toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 2 : d }); };
  var brl = function (n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  // Calendário: cada dia do intervalo, marcado se entrou ou não na conta.
  var WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function D(o) { return new Date(o * 86400000); }
  function dow(o) { return D(o).getUTCDay(); }
  function kind(o, d, lo, hi, start) {
    if (o < lo || o > hi) return 'off';
    if (o === start) return 'start';
    if (d.uteis && (dow(o) === 0 || dow(o) === 6)) return 'we';
    if (d.uteis && d.excl.indexOf(o) > -1) return 'ex';
    return 'in';
  }
  function empty(id) { document.getElementById(id).innerHTML = '<div class="cal ghost">' + WD.map(function (w) { return '<b>' + w + '</b>'; }).join('') + Array(28).fill('<i></i>').join('') + '</div>'; }
  Kit.onCalc(function (d) {
    var id = document.getElementById('panel-contar').hidden ? 'fig-sm' : 'fig-ct', el = document.getElementById(id);
    if (!d) return empty(id);
    var lo = Math.min(d.from, d.to), hi = Math.max(d.from, d.to), a = lo - dow(lo), z = hi + 6 - dow(hi), weeks = (z - a + 1) / 7, h = '', o;
    var legend = '<div class="legend"><span><i class="start"></i>início</span><span><i class="in"></i>contado</span>' + (d.uteis ? '<span><i class="we"></i>pulado</span>' : '') + '</div>';
    if (weeks <= 7) {
      h = '<div class="cal">' + WD.map(function (w) { return '<b>' + w + '</b>'; }).join('');
      for (o = a; o <= z; o++) {
        var t = D(o), n = t.getUTCDate(), k = kind(o, d, lo, hi, d.from);
        h += '<i class="' + k + (o === d.to && o !== d.from ? ' end' : '') + '">' + (n === 1 || o === a ? n + '<small>' + MES[t.getUTCMonth()] + '</small>' : n) + '</i>';
      }
      el.innerHTML = h + '</div>' + legend;
    } else if (weeks <= 60) {
      var c = 480 / weeks, g = Math.min(4, c * 0.2), s = '', last = -1, lastX = -99;
      for (o = a; o <= z; o++) {
        var wk = Math.floor((o - a) / 7), kd = kind(o, d, lo, hi, d.from), x = wk * c, m = D(o).getUTCMonth();
        if (kd !== 'off') s += R(x, 20 + dow(o) * 17, c - g, 14, kd === 'start' ? 'f2' : o === d.to ? 'fend' : kd === 'in' ? 'f1' : 'fl', 4);
        if (m !== last && dow(o) === 0) { last = m; if (x - lastX > 34 && x < 455) { s += X(x, 12, MES[m]); lastX = x; } }
      }
      el.innerHTML = '<svg viewBox="0 0 480 142">' + s + '</svg>' + legend;
    } else {
      var tot = hi - lo, we = 0;
      for (o = d.from; o !== d.to;) { o += d.to > d.from ? 1 : -1; if (kind(o, d, lo, hi, d.from) !== 'in') we++; }
      var w = tot ? 480 * (tot - we) / tot : 480;
      el.innerHTML = '<svg viewBox="0 0 480 96">' + R(0, 26, 480, 36, 'fl', 10) + R(0, 26, w, 36, 'f1', 10) + X(0, 14, nf(tot - we) + (tot - we === 1 ? ' dia contado' : ' dias contados'), 'b') + (we ? X(480, 14, nf(we) + ' pulados', '', 'end') : '') + X(0, 86, D(lo).getUTCFullYear()) + X(480, 86, D(hi).getUTCFullYear(), '', 'end') + '</svg>';
    }
  });
})();
