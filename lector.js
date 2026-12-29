/* Lector de textos: encuentra datos, entiende qué se pide y prepara la respuesta.
   Son reglas que se ejecutan en el navegador. El texto no sale de la página. */
(function () {
  "use strict";
  var caja = document.getElementById("lector");
  if (!caja) return;
  var $ = function (s) { return caja.querySelector(s); };
  var MESES = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
  var REGLAS = [
    ["Correo", /[\w.+-]+@[\w-]+\.[\w.]*\w/g],
    ["Referencia", /(?:factura|albar[aá]n|pedido|presupuesto)\s+(?:n\.?\s?º?\s*)?[A-Z]{0,4}[-\/]?\d[\w\/-]*/gi],
    ["Importe", /\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?\s?(?:€|euros?)|\d+(?:,\d{1,2})?\s?(?:€|euros?)/gi],
    ["Teléfono", /(?:^|[^\d])([6789]\d{2}[ ]?\d{3}[ ]?\d{3}|[6789]\d{2}(?: \d{2}){3})(?!\d)/g],
    ["Cantidad", /\d+\s(?:cajas?|pal[eé]s?|unidades|personas?|kilos?|kg|noches?|botellas?|sacos?)/gi],
    ["Hora", /(?:a las )?\d{1,2}:\d{2}|a las \d{1,2}/gi],
    ["Fecha", new RegExp("\\d{1,2}[\\/-]\\d{1,2}(?:[\\/-]\\d{2,4})?|\\d{1,2} de (?:" + MESES + ")(?: de \\d{4})?|pasado mañana|(?:hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo)(?![a-záéíóúñ])", "gi")]
  ];
  var EJEMPLOS = {
    albaran: "Hola, os dejo el pedido en la puerta.\nEl albarán A-2087 dice 50 cajas, pero en el almacén hemos contado 48 cajas.\nLlegó el 12 de marzo a las 9:30.",
    reserva: "Buenas, quería una mesa para 6 personas el sábado a las 21:30.\nMi teléfono es el 600 000 000. ¡Gracias!",
    factura: "Os adjunto la factura F-0315 del 3 de marzo, por 1.240,50 €.\nPara cualquier cosa, talleres@example.com",
    duda: "Hola! ¿Abrís el domingo por la tarde?",
    raro: "Lo de siempre, pero esta vez como la otra vez no, como la anterior."
  };

  function leer(texto) {
    var hallados = [];
    REGLAS.forEach(function (r, orden) {
      var m; r[1].lastIndex = 0;
      while ((m = r[1].exec(texto))) {
        var valor = m[1] || m[0], ini = m.index + m[0].indexOf(valor);
        if (!hallados.some(function (h) { return ini < h.fin && ini + valor.length > h.ini; })) hallados.push({ tipo: r[0], orden: orden, valor: valor, ini: ini, fin: ini + valor.length });
      }
    });
    return hallados.sort(function (a, b) { return a.ini - b.ini; });
  }

  function preparar(texto, datos) {
    var min = texto.toLowerCase();
    var de = function (t) { return datos.filter(function (d) { return d.tipo === t; }).map(function (d) { return d.valor; }); };
    var cant = de("Cantidad"), ref = de("Referencia")[0], fecha = de("Fecha")[0], hora = de("Hora")[0], imp = de("Importe")[0];
    var dia = function (f) { return /^(hoy|mañana|pasado)/i.test(f) ? f : "el " + f; };
    var a = parseInt(cant[0], 10), b = parseInt(cant[1], 10);
    if (cant.length > 1 && cant[0].replace(/\d+\s/, "").toLowerCase() === cant[1].replace(/\d+\s/, "").toLowerCase() && a !== b)
      return { que: "No cuadran las cantidades", borrador: "Hola:\n\n" + (ref ? "En el " .replace("el", /^factura/i.test(ref) ? "la" : "el") + ref.replace(/^\S+/, function (x) { return x.toLowerCase(); }) : "En el documento") + " figuran " + cant[0] + " y hemos contado " + cant[1] + ". " + (a > b ? "Faltan " : "Sobran ") + Math.abs(a - b) + ".\n\n¿Podéis revisarlo y decirnos cómo lo resolvemos?" };
    if (/mesa|reserva|noches?|habitaci/.test(min) && (cant.length || fecha))
      return { que: "Quieren reservar", borrador: "Hola:\n\nHemos recibido tu petición" + (cant[0] ? " para " + cant[0] : "") + (fecha ? ", " + dia(fecha) : "") + (hora ? " " + (/^a las/i.test(hora) ? hora : "a las " + hora) : "") + ".\n\nTe la confirmamos en cuanto revisemos la disponibilidad." };
    if (/factura/.test(min) && imp)
      return { que: "Hay una factura para registrar", borrador: "Registro propuesto\n\n" + (ref ? ref.charAt(0).toUpperCase() + ref.slice(1) : "Factura sin número") + "\nFecha: " + (fecha || "no aparece") + "\nImporte: " + imp + (ref && fecha ? "" : "\n\nFaltan datos. Conviene pedirlos antes de registrarla.") };
    if (/falta|pendiente|reclam/.test(min) && /factura|documento|recibo|extracto/.test(min))
      return { que: "Reclaman un documento", borrador: "Hola:\n\nTomamos nota" + (ref ? " de la " + ref.toLowerCase() : "") + ". Lo buscamos y te lo enviamos.\n\nUn saludo." };
    if (/abr[ií]s|abiert|horario|cerr[aá]is/.test(min))
      return { que: "Preguntan por el horario", borrador: "Hola:\n\nGracias por escribir. " + (fecha ? fecha.charAt(0).toUpperCase() + fecha.slice(1) + ": " : "") + "[tu horario].\n\n¡Te esperamos!" };
    return { que: "No está claro qué piden", borrador: "", duda: true };
  }

  var area = $("textarea"), fondo = $(".lector-marcas"), ficha = $(".ficha"), turno = 0;
  function pintar() {
    var texto = area.value, t0 = performance.now(), datos = leer(texto), r = preparar(texto, datos), ms = performance.now() - t0;
    fondo.textContent = "";
    var pos = 0;
    datos.forEach(function (d) {
      fondo.appendChild(document.createTextNode(texto.slice(pos, d.ini)));
      var m = document.createElement("mark"); m.textContent = d.valor; fondo.appendChild(m); pos = d.fin;
    });
    fondo.appendChild(document.createTextNode(texto.slice(pos) + "\n"));
    ficha.textContent = "";
    datos.forEach(function (d, n) {
      var li = document.createElement("li"), s = document.createElement("span"), b = document.createElement("strong");
      s.textContent = d.tipo; b.textContent = d.valor; li.append(s, b); li.style.animationDelay = n * 60 + "ms"; ficha.appendChild(li);
    });
    if (!datos.length) { var v = document.createElement("li"); v.textContent = "Sin datos reconocibles"; ficha.appendChild(v); }
    $("#lector-que").textContent = texto.trim() ? r.que : "Escribe algo para empezar";
    $("#lector-borrador").textContent = !texto.trim() ? "" : r.duda ? "El sistema no se lo inventa: aparta el mensaje y avisa a una persona." : r.borrador;
    $(".lector-mandos").hidden = !texto.trim() || !!r.duda;
    $("#lector-tiempo").textContent = "Leído en " + Math.max(ms, .1).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " milisegundos, sin salir de tu navegador.";
    $("#lector-decision").textContent = "";
    caja.classList.remove("aprobado", "descartado");
    fondo.scrollTop = area.scrollTop;
  }
  area.addEventListener("input", function () { turno++; marcar(null); pintar(); });
  area.addEventListener("scroll", function () { fondo.scrollTop = area.scrollTop; });

  var botones = Array.prototype.slice.call(caja.querySelectorAll("[data-ejemplo]"));
  function marcar(b) { botones.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }
  var calma = document.documentElement.classList.contains("calma");
  function teclear(texto) {
    var mio = ++turno, n = 0;
    if (calma) { area.value = texto; pintar(); return; }
    (function sigue() {
      if (mio !== turno) return;
      n = Math.min(texto.length, n + 3); area.value = texto.slice(0, n); pintar();
      if (n < texto.length) setTimeout(sigue, 22);
    })();
  }
  botones.forEach(function (b) { b.addEventListener("click", function () { marcar(b); teclear(EJEMPLOS[b.dataset.ejemplo]); }); });

  $("#aprobar").addEventListener("click", function () {
    caja.classList.remove("descartado"); caja.classList.add("aprobado");
    $("#lector-decision").textContent = "Aprobado por ti. En tu empresa saldría ahora; aquí no se envía nada.";
  });
  $("#descartar").addEventListener("click", function () {
    caja.classList.remove("aprobado"); caja.classList.add("descartado");
    $("#lector-decision").textContent = "Descartado. No sale nada sin tu visto bueno.";
  });

  marcar(botones[0]); area.value = EJEMPLOS.albaran; pintar();
})();
