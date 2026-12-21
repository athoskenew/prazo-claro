(function () {
  'use strict';

  var MIN_ORD = toOrdinal(1900, 1, 1);
  var MAX_ORD = toOrdinal(2100, 12, 31);
  var MAX_DAYS = 36500;
  var MAX_EXCL = 50;
  var WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  var DEMO_SM = { inicio: '2027-03-01', dias: '10', tipo: 'uteis' };
  var DEMO_CT = { inicio: '2027-03-01', fim: '2027-03-15' };

  function toOrdinal(y, m, d) {
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function parseIsoDate(str) {
    if (typeof str !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    var y = parseInt(m[1], 10);
    var mo = parseInt(m[2], 10);
    var d = parseInt(m[3], 10);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    var ord = toOrdinal(y, mo, d);
    if (ord < MIN_ORD || ord > MAX_ORD) return null;
    return ord;
  }

  function ordinalToDateParts(ord) {
    var dt = new Date(ord * 86400000);
    return {
      y: dt.getUTCFullYear(),
      m: dt.getUTCMonth() + 1,
      d: dt.getUTCDate(),
      dow: dt.getUTCDay()
    };
  }

  function formatPtDate(ord) {
    var p = ordinalToDateParts(ord);
    var dd = p.d < 10 ? '0' + p.d : '' + p.d;
    var mm = p.m < 10 ? '0' + p.m : '' + p.m;
    return dd + '/' + mm + '/' + p.y;
  }

  function weekdayOf(ord) {
    return WEEKDAYS[ordinalToDateParts(ord).dow];
  }

  function isWeekend(ord) {
    var dow = ordinalToDateParts(ord).dow;
    return dow === 0 || dow === 6;
  }

  function setError(inputEl, errEl, msg) {
    if (!errEl) return;
    if (msg) {
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
      errEl.textContent = msg;
    } else {
      if (inputEl) inputEl.removeAttribute('aria-invalid');
      errEl.textContent = '';
    }
  }

  // Tema claro/escuro apenas em memória (sem localStorage)
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-ct-theme') === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-ct-theme', cur === 'dark' ? 'light' : 'dark');
    });
  }

  var tabSomar = document.getElementById('tab-somar');
  var tabContar = document.getElementById('tab-contar');
  var panelSomar = document.getElementById('panel-somar');
  var panelContar = document.getElementById('panel-contar');
  if (!tabSomar || !tabContar || !panelSomar || !panelContar) return;

  // Lista compartilhada de datas extras a excluir (apenas em memória)
  var excludedOrds = [];

  function hasExcluded(ord) {
    return excludedOrds.indexOf(ord) !== -1;
  }

  function renderExcluded() {
    var countSm = document.getElementById('excl-count-sm');
    var countCt = document.getElementById('excl-count-ct');
    if (countSm) countSm.textContent = String(excludedOrds.length);
    if (countCt) countCt.textContent = String(excludedOrds.length);

    ['excl-list-sm', 'excl-list-ct'].forEach(function (listId) {
      var ul = document.getElementById(listId);
      if (!ul) return;
      ul.innerHTML = '';
      excludedOrds.forEach(function (ord) {
        var li = document.createElement('li');
        li.className = 'excl-chip';
        var span = document.createElement('span');
        span.textContent = formatPtDate(ord);
        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'excl-chip__rm';
        rm.setAttribute('aria-label', 'Remover data ' + formatPtDate(ord));
        rm.textContent = '×';
        rm.addEventListener('click', function () {
          excludedOrds = excludedOrds.filter(function (x) { return x !== ord; });
          renderExcluded();
          calcSomar();
          calcContar();
        });
        li.appendChild(span);
        li.appendChild(rm);
        ul.appendChild(li);
      });
    });
  }

  function addExcludedFrom(inputId, errId) {
    var inp = document.getElementById(inputId);
    var err = document.getElementById(errId);
    var ord = parseIsoDate(inp.value);
    if (ord === null) {
      setError(inp, err, 'Escolha uma data válida entre 01/01/1900 e 31/12/2100.');
      return;
    }
    if (hasExcluded(ord)) {
      setError(inp, err, 'Esta data já está na lista de exclusões.');
      return;
    }
    if (excludedOrds.length >= MAX_EXCL) {
      setError(inp, err, 'Limite de 50 datas extras atingido.');
      return;
    }
    setError(inp, err, '');
    excludedOrds.push(ord);
    excludedOrds.sort(function (a, b) { return a - b; });
    inp.value = '';
    renderExcluded();
    calcSomar();
    calcContar();
  }

  document.getElementById('excl-add-sm').addEventListener('click', function () {
    addExcludedFrom('excl-input-sm', 'err-excl-sm');
  });
  document.getElementById('excl-add-ct').addEventListener('click', function () {
    addExcludedFrom('excl-input-ct', 'err-excl-ct');
  });

  // Abas
  function activateTab(mode) {
    var isSomar = mode !== 'contar';
    tabSomar.setAttribute('aria-selected', isSomar ? 'true' : 'false');
    tabContar.setAttribute('aria-selected', isSomar ? 'false' : 'true');
    panelSomar.classList.toggle('hidden', !isSomar);
    panelContar.classList.toggle('hidden', isSomar);
    if (isSomar) calcSomar(); else calcContar();
  }

  tabSomar.addEventListener('click', function () { activateTab('somar'); });
  tabContar.addEventListener('click', function () { activateTab('contar'); });

  // MODO A — Somar ou subtrair dias
  var smInicio = document.getElementById('sm-inicio');
  var smDias = document.getElementById('sm-dias');
  var btnUteis = document.getElementById('btn-uteis');
  var btnCorridos = document.getElementById('btn-corridos');
  var smBadge = document.getElementById('sm-badge');
  var smData = document.getElementById('sm-data');
  var smWeekday = document.getElementById('sm-weekday');
  var smSummary = document.getElementById('sm-summary');
  var smTipo = 'uteis';

  function setSmTipo(tipo) {
    smTipo = tipo === 'corridos' ? 'corridos' : 'uteis';
    btnUteis.setAttribute('aria-pressed', smTipo === 'uteis' ? 'true' : 'false');
    btnCorridos.setAttribute('aria-pressed', smTipo === 'corridos' ? 'true' : 'false');
    calcSomar();
  }

  btnUteis.addEventListener('click', function () { setSmTipo('uteis'); });
  btnCorridos.addEventListener('click', function () { setSmTipo('corridos'); });

  function isDemoSm() {
    return smInicio.value === DEMO_SM.inicio &&
      smDias.value.trim() === DEMO_SM.dias &&
      smTipo === DEMO_SM.tipo &&
      excludedOrds.length === 0;
  }

  function calcSomar() {
    var startOrd = parseIsoDate(smInicio.value);
    var rawDays = smDias.value.trim();
    var valid = true;

    if (startOrd === null) {
      setError(smInicio, document.getElementById('err-sm-inicio'), 'Informe uma data inicial entre 01/01/1900 e 31/12/2100.');
      valid = false;
    } else {
      setError(smInicio, document.getElementById('err-sm-inicio'), '');
    }

    var n = /^-?\d+$/.test(rawDays) ? parseInt(rawDays, 10) : NaN;
    if (isNaN(n) || n < -MAX_DAYS || n > MAX_DAYS) {
      setError(smDias, document.getElementById('err-sm-dias'), 'Informe um número inteiro entre −36.500 e 36.500.');
      valid = false;
    } else {
      setError(smDias, document.getElementById('err-sm-dias'), '');
    }

    if (!valid) {
      smBadge.textContent = 'Corrija os campos indicados';
      smData.textContent = '—';
      smWeekday.textContent = '';
      smSummary.textContent = 'Revise os campos destacados para calcular a data.';
      return;
    }

    var cur = startOrd;
    var step = n < 0 ? -1 : 1;
    var remaining = Math.abs(n);
    var skippedExcl = 0;

    while (remaining > 0) {
      cur += step;
      if (cur < MIN_ORD || cur > MAX_ORD) {
        setError(smDias, document.getElementById('err-sm-dias'), 'O resultado ultrapassa o limite permitido (1900 a 2100).');
        smBadge.textContent = 'Fora do intervalo permitido';
        smData.textContent = '—';
        smWeekday.textContent = '';
        smSummary.textContent = 'Reduza a quantidade de dias para permanecer entre 01/01/1900 e 31/12/2100.';
        return;
      }
      if (smTipo === 'corridos') {
        remaining--;
      } else {
        if (!isWeekend(cur)) {
          if (hasExcluded(cur)) {
            skippedExcl++;
          } else {
            remaining--;
          }
        }
      }
    }

    smBadge.textContent = isDemoSm() ? 'Exemplo ilustrativo — altere os campos' : 'Cálculo personalizado';
    smData.textContent = formatPtDate(cur);
    smWeekday.textContent = weekdayOf(cur);

    if (n === 0) {
      smSummary.textContent = 'Zero dias somados: o resultado permanece na própria data inicial.';
    } else {
      var dirTxt = n > 0 ? 'Avançando ' : 'Retrocedendo ';
      var absN = Math.abs(n);
      var unitTxt = smTipo === 'uteis'
        ? (absN === 1 ? 'dia útil' : 'dias úteis')
        : (absN === 1 ? 'dia corrido' : 'dias corridos');
      if (smTipo === 'uteis') {
        smSummary.textContent = dirTxt + absN + ' ' + unitTxt + '; início excluído; fins de semana e ' + skippedExcl + (skippedExcl === 1 ? ' data extra ignorada.' : ' datas extras ignoradas.');
      } else {
        smSummary.textContent = dirTxt + absN + ' ' + unitTxt + '; início excluído; todas as datas do calendário contadas.';
      }
    }
  }

  smInicio.addEventListener('input', calcSomar);
  smDias.addEventListener('input', calcSomar);

  Array.prototype.forEach.call(document.querySelectorAll('.preset-btn[data-days]'), function (btn) {
    btn.addEventListener('click', function () {
      smDias.value = btn.getAttribute('data-days');
      calcSomar();
    });
  });

  document.getElementById('sm-restore').addEventListener('click', function () {
    smInicio.value = DEMO_SM.inicio;
    smDias.value = DEMO_SM.dias;
    excludedOrds = [];
    renderExcluded();
    setSmTipo(DEMO_SM.tipo);
    calcContar();
  });

  document.getElementById('sm-clear').addEventListener('click', function () {
    smInicio.value = '';
    smDias.value = '';
    excludedOrds = [];
    renderExcluded();
    calcSomar();
    calcContar();
    smInicio.focus();
  });

  // MODO B — Contar intervalo (início, fim]
  var ctInicio = document.getElementById('ct-inicio');
  var ctFim = document.getElementById('ct-fim');
  var ctBadge = document.getElementById('ct-badge');
  var ctUteis = document.getElementById('ct-uteis');
  var ctCorridos = document.getElementById('ct-corridos');
  var ctSummary = document.getElementById('ct-summary');

  function isDemoCt() {
    return ctInicio.value === DEMO_CT.inicio &&
      ctFim.value === DEMO_CT.fim &&
      excludedOrds.length === 0;
  }

  function calcContar() {
    var startOrd = parseIsoDate(ctInicio.value);
    var endOrd = parseIsoDate(ctFim.value);
    var valid = true;

    if (startOrd === null) {
      setError(ctInicio, document.getElementById('err-ct-inicio'), 'Informe uma data inicial entre 01/01/1900 e 31/12/2100.');
      valid = false;
    } else {
      setError(ctInicio, document.getElementById('err-ct-inicio'), '');
    }

    if (endOrd === null) {
      setError(ctFim, document.getElementById('err-ct-fim'), 'Informe uma data final entre 01/01/1900 e 31/12/2100.');
      valid = false;
    } else if (startOrd !== null && endOrd < startOrd) {
      setError(ctFim, document.getElementById('err-ct-fim'), 'A data final deve ser igual ou posterior à data inicial.');
      valid = false;
    } else if (startOrd !== null && (endOrd - startOrd) > MAX_DAYS) {
      setError(ctFim, document.getElementById('err-ct-fim'), 'O intervalo não pode exceder 36.500 dias.');
      valid = false;
    } else {
      setError(ctFim, document.getElementById('err-ct-fim'), '');
    }

    if (!valid) {
      ctBadge.textContent = 'Corrija os campos indicados';
      ctUteis.textContent = '—';
      ctCorridos.textContent = '—';
      ctSummary.textContent = 'Revise as datas destacadas para contar o intervalo.';
      return;
    }

    var corridos = endOrd - startOrd;
    var uteis = 0;
    var appliedExcl = 0;
    for (var o = startOrd + 1; o <= endOrd; o++) {
      if (!isWeekend(o)) {
        if (hasExcluded(o)) {
          appliedExcl++;
        } else {
          uteis++;
        }
      }
    }

    ctBadge.textContent = isDemoCt() ? 'Exemplo ilustrativo — altere os campos' : 'Contagem personalizada';
    ctUteis.textContent = String(uteis);
    ctCorridos.textContent = String(corridos);
    ctSummary.textContent = 'De ' + weekdayOf(startOrd) + ', ' + formatPtDate(startOrd) + ' (excluída) até ' +
      weekdayOf(endOrd) + ', ' + formatPtDate(endOrd) + ' (incluída), com ' + appliedExcl +
      (appliedExcl === 1 ? ' data extra excluída dos dias úteis.' : ' datas extras excluídas dos dias úteis.');
  }

  ctInicio.addEventListener('input', calcContar);
  ctFim.addEventListener('input', calcContar);

  document.getElementById('ct-restore').addEventListener('click', function () {
    ctInicio.value = DEMO_CT.inicio;
    ctFim.value = DEMO_CT.fim;
    excludedOrds = [];
    renderExcluded();
    calcContar();
    calcSomar();
  });

  document.getElementById('ct-clear').addEventListener('click', function () {
    ctInicio.value = '';
    ctFim.value = '';
    excludedOrds = [];
    renderExcluded();
    calcContar();
    calcSomar();
    ctInicio.focus();
  });

  // Inicialização respeitando hash #contar / #somar sem dados pessoais na URL
  if (window.location.hash === '#contar') {
    activateTab('contar');
  } else {
    activateTab('somar');
  }
})();
