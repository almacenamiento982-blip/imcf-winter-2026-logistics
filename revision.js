/* 07-12 · "Modo revisión": sugerencias sobre cada texto. Solo se activa con el enlace de revisión (…?r=CLAVE).
   Sin ese enlace la página se ve igual que siempre. Los datos viven en Supabase (función im-sugerencias). */
(function () {
  'use strict';
  var API = 'https://abrjwvfeymexkwecjpxr.supabase.co/functions/v1/im-sugerencias';
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } };
  var m = /[?&]r=([A-Za-z0-9_-]{12,64})(&|$)/.exec(location.search);
  var K = m ? m[1] : '';
  if (!K) return;   // solo con el enlace de revisión

  var d = document, FILAS = [], ABIERTO = {};
  var es = function () { return d.documentElement.lang !== 'en'; };
  var L = function (a, b) { return es() ? a : b; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var fecha = function (iso) { return new Date(iso).toLocaleString(es() ? 'es-CO' : 'en-US', { timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };

  var css = d.createElement('style');
  css.textContent = '.rv-bar{background:#fff7e6;border:1px solid #f0d49a;border-radius:10px;padding:12px 14px;margin-top:22px}.rv-bar b{font-size:15px}.rv-bar ul{margin:8px 0 0;padding-left:18px}.rv-bar a{color:#B5507A;font-weight:700}' +
    '.rv{margin-top:12px;border-top:1px dashed #d8ccd1;padding-top:10px}.rv-btn{border:1px solid #B5507A;background:#fff;color:#8a2c56;border-radius:6px;font:800 12px "Archivo W",Arial;text-transform:uppercase;letter-spacing:.5px;padding:9px 12px;cursor:pointer}' +
    '.rv-btn.prin{background:#212322;color:#F5B4CB;border-color:#212322}.rv-form{margin-top:10px;display:grid;gap:8px}.rv-form label{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#6d6a6b;display:block;margin-bottom:3px}' +
    '.rv-form input,.rv-form textarea,.rv-form select{width:100%;border:1px solid #cfc6c9;border-radius:7px;padding:9px 10px;font:14px/1.45 "Archivo W",Arial;background:#fff}.rv-form textarea{resize:vertical}' +
    '.rv-item{background:#fff7e6;border:1px solid #f0d49a;border-radius:8px;padding:10px 12px;margin-top:8px;font-size:14px}.rv-item.aplicada{background:#eaf7ee;border-color:#b7e0c4}.rv-item.descartada{opacity:.55}' +
    '.rv-item small{display:block;color:#6d6a6b;margin-bottom:4px}.rv-item pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#fff;border:1px solid #eee;border-radius:6px;padding:9px;margin:8px 0 0;font:13.5px/1.45 "Archivo W",Arial}' +
    '.rv-acc{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.rv-acc .rv-btn{padding:6px 9px;font-size:11px}' +
    '.pend li[data-p]{margin:10px 0}.rv-p{margin-top:2px}.rv-p .rv-acc{margin-top:5px}.rv-p .rv-form{margin-top:6px;max-width:640px}' +
    '.rv-resp{background:#eaf7ee;border:1px solid #b7e0c4;border-radius:7px;padding:7px 10px;margin-top:5px;font-size:14px;max-width:640px;overflow-wrap:anywhere}.rv-resp small{color:#6d6a6b;margin-left:6px}' +
    '.rv-resp button{float:right;border:0;background:none;color:#8a2c56;font-weight:800;cursor:pointer;padding:0 0 0 10px}';
  d.head.appendChild(css);

  function pedir(o) {
    o.k = K;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error); FILAS = j.filas; pintar(); return j; });
  }

  function titulo(id) {
    if (id === 'general') return L('Datos del camp y pendientes', 'Camp details and pending items');
    var e = d.querySelector('#' + id + ' h3');
    return e ? e.textContent : id;
  }

  function textoActual(id, idioma) {
    if (id === 'general') return '';
    if (id.charAt(0) === 'e') {
      var f = d.querySelector('[data-prev="' + id + '"]'), b = f && f.contentDocument && f.contentDocument.body;
      var asunto = d.querySelectorAll('#' + id + ' dd')[1];
      return (asunto ? 'Subject: ' + asunto.textContent + '\n\n' : '') + (b ? b.innerText.replace(/\n{3,}/g, '\n\n').trim() : '');
    }
    var x = d.querySelector('.burbuja[data-m="' + id + '"][data-l="' + (idioma || 'en') + '"]');
    return x ? x.innerText.trim() : '';
  }

  function formulario(id) {
    var wa = /^[wx]/.test(id), idioma = wa ? 'en' : '';
    var actual = textoActual(id, idioma);
    return '<form class="rv-form" data-rv-form="' + id + '">' +
      '<div><label>' + L('Tu nombre', 'Your name') + '</label><input name="autor" maxlength="60" required value="' + esc(ls('imcf-rev-autor') || 'Eduardo') + '"></div>' +
      (wa ? '<div><label>' + L('Texto en', 'Text in') + '</label><select name="idioma"><option value="en">English</option><option value="es">Español</option></select></div>' : '') +
      (id === 'general' ? '' : '<div><label>' + L('Texto propuesto (edítalo directamente)', 'Suggested text (edit it directly)') + '</label><textarea name="propuesta" rows="9" maxlength="6000">' + esc(actual) + '</textarea></div>') +
      '<div><label>' + L('Comentario', 'Comment') + '</label><textarea name="comentario" rows="3" maxlength="1500" placeholder="' + L('¿Qué cambiarías o qué falta?', 'What would you change or what is missing?') + '"></textarea></div>' +
      '<div class="rv-acc"><button type="submit" class="rv-btn prin">' + L('Guardar sugerencia', 'Save suggestion') + '</button><button type="button" class="rv-btn" data-rv-cerrar="' + id + '">' + L('Cancelar', 'Cancel') + '</button></div></form>';
  }

  function item(f) {
    var est = { pendiente: L('Pendiente', 'Pending'), aplicada: L('Aplicada', 'Applied'), descartada: L('Descartada', 'Dismissed') }[f.estado] || f.estado;
    return '<div class="rv-item ' + esc(f.estado) + '"><small><b>' + esc(f.autor) + '</b> · ' + fecha(f.creado) + (f.idioma ? ' · ' + (f.idioma === 'es' ? 'Español' : 'English') : '') + ' · ' + est + '</small>' +
      (f.comentario ? '<div>' + esc(f.comentario).replace(/\n/g, '<br>') + '</div>' : '') +
      (f.propuesta ? '<pre>' + esc(f.propuesta) + '</pre>' : '') +
      '<div class="rv-acc">' + (f.propuesta ? '<button type="button" class="rv-btn" data-rv-copiar="' + f.id + '">' + L('Copiar texto', 'Copy text') + '</button>' : '') +
      (f.estado !== 'aplicada' ? '<button type="button" class="rv-btn" data-rv-estado="' + f.id + '" data-v="aplicada">' + L('Marcar aplicada', 'Mark applied') + '</button>' : '') +
      (f.estado !== 'pendiente' ? '<button type="button" class="rv-btn" data-rv-estado="' + f.id + '" data-v="pendiente">' + L('Volver a pendiente', 'Back to pending') + '</button>' : '<button type="button" class="rv-btn" data-rv-estado="' + f.id + '" data-v="descartada">' + L('Descartar', 'Dismiss') + '</button>') +
      '<button type="button" class="rv-btn" data-rv-borrar="' + f.id + '">' + L('Borrar', 'Delete') + '</button></div></div>';
  }

  var VERANO = ['p_arrival', 'p_ceremony', 'p_dismissal', 'p_bring', 'p_cleats', 'p_closing'];   // se confirman con un toque si van igual
  var esDato = function (f) { return f.texto_id.indexOf('p_') === 0; };

  function respuesta(f) {
    return '<div class="rv-resp"><button type="button" data-rv-borrar="' + f.id + '" aria-label="' + L('Borrar', 'Delete') + '">✕</button><b>' + esc(f.autor) + ':</b> ' + esc(f.comentario).replace(/\n/g, '<br>') + '<small>' + fecha(f.creado) + '</small></div>';
  }

  /* cada pendiente: respuestas guardadas + botón para agregar la información (el formulario abierto no se toca al refrescar) */
  function pintarDatos() {
    d.querySelectorAll('#pendientes li[data-p]').forEach(function (li) {
      var id = li.getAttribute('data-p');
      if (!li.querySelector('.rv-p')) {
        var x = d.createElement('div');
        x.className = 'rv-p';
        x.innerHTML = '<div data-rv-pl></div><div data-rv-pf></div><div class="rv-acc" data-rv-pb></div>';
        li.appendChild(x);
      }
      var filas = FILAS.filter(function (f) { return f.texto_id === id; }).reverse();
      li.querySelector('[data-rv-pl]').innerHTML = filas.map(respuesta).join('');
      li.querySelector('[data-rv-pb]').innerHTML = (VERANO.indexOf(id) >= 0 && !filas.length ? '<button type="button" class="rv-btn" data-rv-igual="' + id + '">' + L('✓ Va igual', '✓ Same as summer') + '</button>' : '') +
        '<button type="button" class="rv-btn" data-rv-add="' + id + '">' + L('+ Agregar información', '+ Add information') + '</button>';
    });
  }

  function nombre() {
    var n = ls('imcf-rev-autor');
    if (!n) { n = (prompt(L('¿Tu nombre?', 'Your name?'), 'Eduardo') || '').trim(); if (n) ls('imcf-rev-autor', n); }
    return n;
  }

  function anclas() {
    var xs = [['general', d.getElementById('datos')]];
    d.querySelectorAll('.msg,.correo').forEach(function (a) { xs.push([a.id, a]); });
    return xs;
  }

  /* crea el bloque de cada texto una sola vez (así no se pierde lo que se esté escribiendo al refrescar) */
  function montar() {
    anclas().forEach(function (x) {
      var id = x[0], caja = x[1];
      if (!caja || caja.querySelector(':scope > .rv')) return;
      var rv = d.createElement('div');
      rv.className = 'rv';
      rv.setAttribute('data-rv', id);
      rv.innerHTML = '<button type="button" class="rv-btn" data-rv-abrir="' + id + '"></button><div data-rv-f></div><div data-rv-l></div>';
      caja.appendChild(rv);
    });
    if (!d.getElementById('rv-bar')) {
      var bar = d.createElement('div');
      bar.id = 'rv-bar';
      bar.className = 'rv-bar';
      var main = d.querySelector('main');
      main.insertBefore(bar, main.firstChild);
    }
  }

  function pintar() {
    montar();
    anclas().forEach(function (x) {
      var id = x[0], rv = x[1] && x[1].querySelector(':scope > .rv');
      if (!rv) return;
      rv.querySelector('[data-rv-abrir]').textContent = id === 'general' ? L('✎ Comentar los datos y pendientes', '✎ Comment on details and pending items') : L('✎ Sugerir un cambio', '✎ Suggest a change');
      rv.querySelector('[data-rv-l]').innerHTML = FILAS.filter(function (f) { return f.texto_id === id; }).map(item).join('');
    });
    pintarDatos();
    var pend = FILAS.filter(function (f) { return f.estado === 'pendiente' && !esDato(f); }), por = {};
    var datos = {}; FILAS.filter(esDato).forEach(function (f) { if (d.querySelector('#pendientes li[data-p="' + f.texto_id + '"]')) datos[f.texto_id] = 1; });
    var nd = Object.keys(datos).length, td = d.querySelectorAll('#pendientes li[data-p]').length;
    pend.forEach(function (f) { por[f.texto_id] = (por[f.texto_id] || 0) + 1; });
    d.getElementById('rv-bar').innerHTML = '<b>' + L('Modo revisión · ', 'Review mode · ') + (pend.length ? pend.length + L(pend.length === 1 ? ' sugerencia pendiente' : ' sugerencias pendientes', pend.length === 1 ? ' pending suggestion' : ' pending suggestions') : L('sin sugerencias pendientes', 'no pending suggestions')) + '</b>' +
      '<div>' + L('Usa "Sugerir un cambio" debajo de cada texto. No compartas este enlace con las familias.', 'Use "Suggest a change" under each text. Do not share this link with families.') + '</div>' +
      '<div><a href="#pendientes">' + L('Datos agregados: ', 'Details added: ') + nd + L(' de ', ' of ') + td + '</a></div>' +
      (pend.length ? '<ul>' + Object.keys(por).map(function (id) { return '<li><a href="#' + (id === 'general' ? 'datos' : id) + '" data-rv-ir>' + esc(titulo(id)) + '</a> (' + por[id] + ')</li>'; }).join('') + '</ul>' : '');
  }

  function aviso(t) {
    var e = d.getElementById('toast');
    e.textContent = t;
    e.hidden = false;
    clearTimeout(aviso.t);
    aviso.t = setTimeout(function () { e.hidden = true; }, 3200);
  }
  var fallo = function () { aviso(L('No se pudo conectar. Revisa el enlace de revisión e intenta de nuevo.', 'Could not connect. Check the review link and try again.')); };

  d.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button');
    if (!b) return;
    if (b.dataset.rvAdd) {
      var caja = b.closest('li').querySelector('[data-rv-pf]');
      caja.innerHTML = caja.innerHTML ? '' : '<form class="rv-form" data-rv-pform="' + b.dataset.rvAdd + '"><input name="autor" maxlength="60" required placeholder="' + L('Tu nombre', 'Your name') + '" value="' + esc(ls('imcf-rev-autor') || 'Eduardo') + '">' +
        '<textarea name="comentario" rows="2" maxlength="1500" required placeholder="' + L('Escribe la información', 'Type the information') + '"></textarea><div class="rv-acc"><button type="submit" class="rv-btn prin">' + L('Guardar', 'Save') + '</button></div></form>';
      if (caja.innerHTML) caja.querySelector('textarea').focus();
      return;
    }
    if (b.dataset.rvIgual) {
      var quien = nombre();
      if (quien) { b.disabled = true; pedir({ accion: 'guardar', texto_id: b.dataset.rvIgual, idioma: '', autor: quien, comentario: L('Confirmado: va igual que en el verano.', 'Confirmed: same as summer.'), propuesta: '' }).catch(function () { b.disabled = false; fallo(); }); }
      return;
    }
    var id = b.getAttribute('data-rv-abrir');
    if (id) {
      var f = b.parentNode.querySelector('[data-rv-f]');
      f.innerHTML = f.innerHTML ? '' : formulario(id);
      return;
    }
    if (b.hasAttribute('data-rv-cerrar')) { b.closest('[data-rv-f]').innerHTML = ''; return; }
    if (b.dataset.rvCopiar) {
      var x = FILAS.filter(function (r) { return String(r.id) === b.dataset.rvCopiar; })[0];
      if (x && navigator.clipboard) navigator.clipboard.writeText(x.propuesta).then(function () { aviso(L('Copiado', 'Copied')); });
      return;
    }
    if (b.dataset.rvEstado) { pedir({ accion: 'estado', id: +b.dataset.rvEstado, estado: b.dataset.v }).catch(fallo); return; }
    if (b.dataset.rvBorrar && confirm(L('¿Borrar esto?', 'Delete this?'))) pedir({ accion: 'borrar', id: +b.dataset.rvBorrar }).catch(fallo);
  });

  /* al cambiar el idioma del texto en el formulario, carga ese texto (si no se había editado) */
  d.addEventListener('change', function (ev) {
    var s = ev.target;
    if (!s.closest || s.name !== 'idioma') return;
    var f = s.closest('[data-rv-form]'), t = f.querySelector('[name=propuesta]'), id = f.getAttribute('data-rv-form');
    if (t.value === textoActual(id, s.value === 'es' ? 'en' : 'es')) t.value = textoActual(id, s.value);
  });

  d.addEventListener('submit', function (ev) {
    var pf = ev.target.closest && ev.target.closest('[data-rv-pform]');
    if (!pf) return;
    ev.preventDefault();
    var quien = pf.autor.value.trim(), texto = pf.comentario.value.trim(), boton = pf.querySelector('[type=submit]');
    if (!quien || !texto) return;
    ls('imcf-rev-autor', quien);
    boton.disabled = true;
    pedir({ accion: 'guardar', texto_id: pf.getAttribute('data-rv-pform'), idioma: '', autor: quien, comentario: texto, propuesta: '' })
      .then(function () { pf.parentNode.innerHTML = ''; aviso(L('Guardado. Gracias.', 'Saved. Thank you.')); })
      .catch(function () { boton.disabled = false; fallo(); });
  });

  d.addEventListener('submit', function (ev) {
    var f = ev.target.closest && ev.target.closest('[data-rv-form]');
    if (!f) return;
    ev.preventDefault();
    var id = f.getAttribute('data-rv-form'), idioma = f.idioma ? f.idioma.value : '', autor = f.autor.value.trim();
    var prop = f.propuesta ? f.propuesta.value.trim() : '', com = f.comentario.value.trim();
    if (prop === textoActual(id, idioma).trim()) prop = '';   // si no cambió el texto, solo va el comentario
    if (!prop && !com) { aviso(L('Cambia el texto o escribe un comentario.', 'Change the text or write a comment.')); return; }
    ls('imcf-rev-autor', autor);
    var btn = f.querySelector('[type=submit]');
    btn.disabled = true;
    pedir({ accion: 'guardar', texto_id: id, idioma: idioma, autor: autor, comentario: com, propuesta: prop })
      .then(function () { f.parentNode.innerHTML = ''; aviso(L('Sugerencia guardada. Gracias.', 'Suggestion saved. Thank you.')); })
      .catch(function () { btn.disabled = false; fallo(); });
  });

  d.addEventListener('imcf-render', function () { pintar(); });
  var cargar = function () { pedir({ accion: 'leer' }).catch(fallo); };
  pintar();
  cargar();
  setInterval(function () { if (!d.hidden) cargar(); }, 45000);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) cargar(); });
})();
