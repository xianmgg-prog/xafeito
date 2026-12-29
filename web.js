(function () {
  "use strict";
  var CORREO = "urdalia71@gmail.com";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Quien pide menos movimiento ve la página en calma, y puede activarlo si quiere
  var mover = $("#mover");
  if (mover) mover.addEventListener("click", function () {
    try { sessionStorage.setItem("movimiento", "si"); } catch (e) { /* sin almacenamiento, se queda en calma */ }
    scrollTo(0, 0); location.reload();
  });

  // Menú en el móvil
  var boton = $(".menu-boton"), menu = $("#menu");
  function cerrar() { menu.classList.remove("abierto"); boton.setAttribute("aria-expanded", "false"); }
  boton.addEventListener("click", function () {
    boton.setAttribute("aria-expanded", String(menu.classList.toggle("abierto")));
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) cerrar(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrar(); boton.focus(); }
  });

  // Palitos: grupos de cinco, con el quinto cruzado
  function grupo(n) {
    var d = "", x, i;
    for (i = 0; i < Math.min(n, 4); i++) {
      x = 5 + i * 8;
      d += '<path d="M' + (x + (i % 2)) + " " + (3 + (i * 3) % 4) + "L" + (x - 1 + (i % 3)) + " " + (29 + (i * 2) % 3) + '"/>';
    }
    if (n === 5) d += '<path d="M1 23L34 9"/>';
    var ancho = n === 5 ? 36 : 6 + n * 8;
    return '<svg viewBox="0 0 ' + ancho + ' 32" width="' + ancho + '" height="32">' + d + "</svg>";
  }
  function pintar(caja, n) {
    var html = "";
    for (var i = n; i > 0; i -= 5) html += grupo(Math.min(i, 5));
    caja.innerHTML = html;
  }
  $$("[data-fijo]").forEach(function (c) { pintar(c, +c.dataset.fijo); });

  function copiar(texto, estado) {
    function bien() { estado.textContent = "Copiado"; setTimeout(function () { estado.textContent = ""; }, 2500); }
    function mal() { estado.textContent = "No se ha podido copiar. Selecciona el texto y pulsa Ctrl+C."; }
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(bien, mal); else mal();
  }

  // Hoja de la portada
  var hoja = $("#hoja"), mayor = null;
  if (hoja) {
    var filas = $$(".fila", hoja);
    var horas = function (h) { return h.toLocaleString("es-ES", { maximumFractionDigits: 1 }); };
    var calcular = function () {
      mayor = null;
      filas.forEach(function (f) {
        var veces = +f.dataset.veces, min = Math.max(0, +$(".min input", f).value || 0);
        var h = veces * min * 4 / 60;
        if (veces && min && (!mayor || h > mayor.h)) mayor = { nombre: $(".tarea", f).value.trim() || "Esa tarea", veces: veces, min: min, h: h };
      });
      $("#res-tarea").textContent = mayor ? "La que más tiempo ocupa: " + mayor.nombre.toLowerCase() : "Añade un palito para empezar.";
      $("#res-horas").textContent = mayor ? horas(mayor.h) + (horas(mayor.h) === "1" ? " hora" : " horas") + " al mes" : "";
    };
    filas.forEach(function (f) {
      pintar($(".palitos", f), +f.dataset.veces);
      var cambiar = function (paso) {
        var n = Math.min(60, Math.max(0, +f.dataset.veces + paso));
        f.dataset.veces = n;
        pintar($(".palitos", f), n);
        $$("path", f).slice(0, -1).forEach(function (p) { p.style.animation = "none"; });
        $(".cuenta", f).textContent = n + (n === 1 ? " vez" : " veces") + " por semana";
        calcular();
      };
      $(".mas", f).addEventListener("click", function () { cambiar(1); });
      $(".menos", f).addEventListener("click", function () { cambiar(-1); });
      f.addEventListener("input", calcular);
    });
    calcular();
    // Embudo: del recuento a las preguntas, al resultado y al contacto
    var pasos = [hoja, $("#preguntas"), $("#veredicto")], migas = $$(".migas li");
    var irA = function (n) {
      pasos.forEach(function (p, i) { p.hidden = i !== n; });
      migas.forEach(function (m, i) {
        m.classList.toggle("hecho", i < n);
        if (i === n) m.setAttribute("aria-current", "step"); else m.removeAttribute("aria-current");
      });
      $("h3", pasos[n]).focus({ preventScroll: true });
      if ($("#diagnostico").getBoundingClientRect().top < 0) $("#diagnostico").scrollIntoView();
    };
    hoja.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!mayor) return;
      $("#p-tarea").textContent = "«" + mayor.nombre.toLowerCase() + "»";
      $("#s-horas").value = Math.round(mayor.h); cuentas();
      irA(1);
    });
    $("#atras").addEventListener("click", function () { irA(0); });
    $("#repetir").addEventListener("click", function () { $("#preguntas").reset(); irA(0); });
    $("#preguntas").addEventListener("submit", function (e) {
      e.preventDefault();
      var r = [1, 2, 3, 4, 5].map(function (n) { var x = $("input[name=p" + n + "]:checked"); return x && x.value; });
      var faltan = r.filter(function (x) { return !x; }).length;
      $("#p-error").textContent = faltan ? (faltan === 1 ? "Falta una pregunta por contestar." : "Faltan " + faltan + " preguntas por contestar.") : "";
      if (faltan) return;
      var titulo, texto;
      if (r[4] === "no") { titulo = "No empieces por esta"; texto = "Lleva datos delicados. Antes de tocarla hay que consultar a un jurista. Mientras tanto, busca otra tarea que no los tenga."; }
      else if (r[3] === "no") { titulo = "No empieces por esta"; texto = "Si nadie puede revisar el resultado, un error llega al cliente. Primero hay que decidir quién lo comprueba."; }
      else if (r[0] === "no" || mayor.h < 1.5) { titulo = "Quizá te baste una plantilla"; texto = "Ocupa poco tiempo o no sale todas las semanas. Prueba antes con una plantilla, un filtro del correo o una función del programa que ya usas."; }
      else if (r[1] === "no" || r[2] === "no") { titulo = "Primero hay que ordenarla"; texto = (r[1] === "no" ? "Cada vez se hace de una forma distinta. " : "La información todavía no está en un archivo. ") + "Con ese paso previo puede ser una buena candidata. Es algo que miraríamos juntos en la primera conversación."; }
      else { titulo = "Buena candidata para una prueba"; texto = "Se repite, sigue los mismos pasos y alguien puede revisarla. El siguiente paso es medirla bien y ver si las cuentas salen."; }
      $("#v-titulo").textContent = titulo; var cuenta = $("#g-resumen").textContent;
      $("#v-texto").textContent = texto + "\n\nCon los valores del gráfico: " + cuenta.charAt(0).toLowerCase() + cuenta.slice(1);
      $("#v-horas").textContent = horas(mayor.h) + " horas al mes, hoy";
      $("#f-tarea").value = mayor.nombre + ". Tardo unos " + mayor.min + " minutos cada vez. Resultado del diagnóstico: " + titulo.toLowerCase() + ".";
      $("#f-veces").value = mayor.veces;
      irA(2);
    });
  }

  // Las cuentas: cuándo se recupera lo invertido, y cuándo no
  var grafico = $("#grafico");
  var euros = function (n) { return Math.round(n).toLocaleString("es-ES") + " €"; };
  function cuentas() {
    var v = {};
    ["horas", "parte", "valor", "cuota", "alta"].forEach(function (id) {
      var s = $("#s-" + id); v[id] = +s.value;
      $("#o-" + id).textContent = s.dataset.u === "€" ? euros(v[id]) : v[id] + " " + s.dataset.u;
    });
    var mes = v.horas * v.parte / 100 * v.valor - v.cuota, fin = mes * 24 - v.alta, pago = mes > 0 ? v.alta / mes : Infinity;
    var arriba = Math.max(fin, 0), abajo = Math.min(-v.alta, fin, 0), rango = Math.max(arriba - abajo, 1);
    var X = function (m) { return 8 + m / 24 * 500; }, Y = function (e) { return 34 + (arriba - e) / rango * 176; };
    var corte = Math.min(24, Math.max(0, pago)), yc = Y(-v.alta + mes * corte), y0 = Y(0), s = "";
    s += '<line class="cero" x1="8" x2="508" y1="' + y0 + '" y2="' + y0 + '"/>';
    s += '<path class="neto pierde" d="M' + X(0) + " " + Y(-v.alta) + "L" + X(corte) + " " + yc + '"/>';
    if (pago < 24) s += '<path class="neto gana" d="M' + X(corte) + " " + yc + "L" + X(24) + " " + Y(fin) + '"/><circle cx="' + X(corte) + '" cy="' + y0 + '" r="8" fill="#ffe15a"/>';
    s += '<text x="8" y="' + (Y(-v.alta) + (Y(-v.alta) > 190 ? 24 : -14)) + '">' + euros(-v.alta) + "</text>";
    s += '<text x="508" text-anchor="end" y="' + (Y(fin) + (mes > 0 ? -14 : 24)) + '">' + euros(fin) + "</text>";
    s += '<text class="tenue" x="8" y="256">Hoy</text><text class="tenue" x="258" y="256" text-anchor="middle">1 año</text><text class="tenue" x="508" y="256" text-anchor="end">2 años</text>';
    grafico.innerHTML = s;
    var m = Math.ceil(pago);
    $("#g-resumen").textContent = mes <= 0 ? "No compensa: la cuota cuesta más que el tiempo que libera."
      : pago > 24 ? "No compensa: tardaría " + (m > 120 ? "más de diez años" : m + " meses") + " en recuperarse."
      : v.alta === 0 ? "Compensa desde el primer mes: " + euros(mes) + " al mes."
      : "Se recupera en " + (m <= 1 ? "un mes" : m + " meses") + " y después deja " + euros(mes) + " al mes.";
  }
  if (grafico) {
    $("#cuentas").addEventListener("input", cuentas);
    $("#no-compensa").addEventListener("click", function () {
      var ej = { horas: 4, parte: 50, valor: 20, cuota: 30, alta: 600 };
      Object.keys(ej).forEach(function (id) { $("#s-" + id).value = ej[id]; });
      cuentas();
    });
    cuentas();
  }

  // Guía: dice en qué punto del recorrido estás y propone el paso siguiente
  var guia = $("#guia");
  if (guia) {
    var ACCIONES = [["Probar con un texto", "#prueba"], ["Hacer la cuenta", "#calcula"], ["Ver qué hacemos", "#servicios"], ["Cuéntanos tu tarea", "#contacto"], ["Escríbenos", "#contacto"]];
    var tramos = $$("[data-etapa]"), enlaces = $$("li a", guia), accion = $("#guia-accion"), etapa = -1, pendiente = false;
    var metodo = $(".hilo-metodo"), contacto = $("#contacto");
    var calma = document.documentElement.classList.contains("calma");
    var revisar = function () {
      pendiente = false;
      var medio = innerHeight * .55, n = 0;
      tramos.forEach(function (t) { if (t.getBoundingClientRect().top < medio) n = +t.dataset.etapa; });
      if (n !== etapa) {
        etapa = n;
        enlaces.forEach(function (a, i) { if (i === n) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
        accion.textContent = ACCIONES[n][0]; accion.setAttribute("href", ACCIONES[n][1]);
      }
      var c = contacto.getBoundingClientRect();
      guia.hidden = scrollY < innerHeight * .5 || c.top < innerHeight * .6;
      guia.style.setProperty("--avance", Math.min(1, scrollY / (contacto.offsetTop || 1)).toFixed(4));
      var r = metodo.getBoundingClientRect();
      if (!calma) metodo.style.setProperty("--tramo", Math.min(1, Math.max(0, (innerHeight * .92 - r.top) / (innerHeight * .6))).toFixed(3));
    };
    var avisar = function () { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } };
    addEventListener("scroll", avisar, { passive: true }); addEventListener("resize", avisar);
    revisar();

    // Los vídeos se inclinan hacia el puntero
    if (!calma && matchMedia("(hover: hover)").matches) $$(".inclina").forEach(function (f) {
      f.addEventListener("pointermove", function (e) {
        var r = f.getBoundingClientRect();
        f.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 14 + "deg");
        f.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 10 + "deg");
      });
      f.addEventListener("pointerleave", function () { f.style.removeProperty("--rx"); f.style.removeProperty("--ry"); });
    });

    // Medidas reales de esta visita
    new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      var h = window.urdaliaHilo, rec = performance.getEntriesByType("resource"), nav = performance.getEntriesByType("navigation")[0];
      var bytes = rec.concat(nav || []).reduce(function (t, r) { return t + (r.encodedBodySize || 0); }, 0);
      $("#m-puntos").textContent = h ? h.puntos.toLocaleString("es-ES") : "En reposo";
      $("#m-fps").textContent = h ? h.fps : "En reposo";
      $("#m-kb").textContent = Math.round(bytes / 1024).toLocaleString("es-ES") + " KB";
      $("#m-ext").textContent = rec.filter(function (r) { return r.name.indexOf(location.origin) !== 0; }).length;
    }).observe($(".medidas"));
  }

  // Demostración: documentos que faltan
  var lista = $("#documentos");
  if (lista) {
    var redactar = function () {
      var faltan = $$("input", lista).filter(function (i) { return !i.checked; }).map(function (i) { return i.value; });
      $("#falta").textContent = !faltan.length ? "está todo" : faltan.length === 1 ? "falta uno: aviso preparado" : "faltan " + faltan.length + ": aviso preparado";
      $("#correo").textContent = !faltan.length
        ? "A este cliente no le falta nada. No hace falta escribirle."
        : "Asunto: Documentos pendientes del 4.º trimestre\n\nHola:\n\nEstamos preparando la documentación de Taller Inventado y todavía nos falta:\n\n- " +
          faltan.join("\n- ") + "\n\n¿Nos lo puedes enviar antes del 11 de enero? Si algo no te corresponde o ya lo has mandado, dínoslo y lo revisamos.\n\nGracias y un saludo,\nMarta, Gestoría Ejemplo";
      $("#copiar-correo").hidden = !faltan.length;
    };
    lista.addEventListener("change", redactar);
    redactar();
    $("#copiar-correo").addEventListener("click", function () { copiar($("#correo").textContent, $(".correo .estado")); });
  }

  // Formación: el reto de las facturas y la petición del taller
  var reto = $("#reto");
  if (reto) {
    reto.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = $$("input", reto).map(function (i) { return i.checked; }), suma = m[1], doble = m[0] || m[3], r;
      if (!m.some(Boolean)) r = "Marca al menos una factura.";
      else if (suma && doble && !m[2]) r = "Las has encontrado. En la L-38, 250 + 52,50 son 302,50 €, no 320,50 €. Y la F-210 está repetida: se paga una sola vez.";
      else if (m[2]) r = "La T-14 está bien: 80 + 16,80 son 96,80 €. Desmárcala y vuelve a mirar.";
      else if (suma) r = "Bien visto: en la L-38 la suma está mal. Queda otro fallo, y no es de cuentas.";
      else r = "Bien visto: la F-210 está repetida. Queda otro fallo: repasa las sumas.";
      $("#reto-res").textContent = r;
    });
    reto.addEventListener("change", function () { $("#reto-res").textContent = ""; });
    $("#pedir-formacion").addEventListener("click", function () {
      $("#f-tarea").value = "Nos interesa la formación en IA para el equipo. Somos unas … personas y trabajamos en …";
      $("#f-veces").value = "";
    });
  }

  // Contacto: prepara un correo, no envía nada por su cuenta
  var form = $("#formulario");
  if (form) {
    var asunto = "Mi tarea más repetida", cuerpo = "";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = $("#f-tarea"), tarea = t.value.trim();
      $("#f-error").textContent = tarea ? "" : "Escribe qué tarea se repite, aunque sea en pocas palabras.";
      t.setAttribute("aria-invalid", String(!tarea));
      if (!tarea) { t.focus(); return; }
      var curso = /^nos interesa la formación/i.test(tarea), veces = $("#f-veces").value.trim();
      asunto = curso ? "Formación en IA para el equipo" : "Mi tarea más repetida";
      cuerpo = "Hola:\n\n" + (curso ? "" : "La tarea que más se repite: ") + tarea +
        (curso && !veces ? "" : "\nVeces por semana: " + (veces || "no lo sé")) +
        "\nPodéis contestarme en: " + ($("#f-contacto").value.trim() || "este mismo correo") + "\n";
      $("#gmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + CORREO + "&su=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);
      $("#salida").hidden = false;
      location.href = "mailto:" + CORREO + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo.replace(/\n/g, "\r\n"));
    });
    $("#copiar-mensaje").addEventListener("click", function () {
      copiar("Para: " + CORREO + "\nAsunto: " + asunto + "\n\n" + cuerpo, $("#salida .estado"));
    });
  }
})();
