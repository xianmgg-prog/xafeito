(function () {
  "use strict";
  // Precios sin IVA. Cada fase: nombre, qué recibe el cliente, horas de ejemplo
  var P = {
    tareas: { h: 80, nombre: "Automatizar una tarea", sigue: 120, sigueH: "1,5 h", caso: "Ejemplo: una tarea de una asesoría pequeña.", f: [
      ["Diagnóstico", "Un informe con la tarea elegida, o con un «no compensa».", 14],
      ["Diseño", "El esquema del proceso y el contrato de datos firmado.", 8],
      ["Construcción y prueba", "La comparación de tiempo y errores, antes y después.", 21],
      ["Lanzamiento", "La automatización en uso y una guía de dos páginas.", 6],
      ["Mantenimiento, 30 días", "Un informe final: qué ahorra y si conviene seguir.", 4]] },
    redes: { h: 70, nombre: "Llevar tus redes", sigue: 700, sigueH: "10 h, unas 12 publicaciones nuevas", caso: "Ejemplo: un negocio con una o dos redes.", f: [
      ["Diagnóstico", "Un resumen de la situación y las cifras de partida.", 4],
      ["Diseño de la estrategia", "La estrategia por escrito y el calendario del primer mes.", 6],
      ["Prueba", "Tres piezas aprobadas y las reglas de estilo.", 6],
      ["Lanzamiento", "El primer mes programado, unas 12 publicaciones.", 10],
      ["Mantenimiento, 30 días", "Un informe comparado con las cifras de partida.", 6]] },
    web: { h: 75, nombre: "Crear tu web", sigue: 75, sigueH: "1 h", caso: "Ejemplo: hasta cinco páginas y un formulario. Una tienda, los pagos o las reservas llevan otro presupuesto.", f: [
      ["Diagnóstico", "La lista cerrada de páginas y de datos que recoge.", 4],
      ["Diseño", "El diseño aprobado antes de construir.", 8],
      ["Construcción y prueba", "La web en una dirección privada, con la seguridad revisada.", 9],
      ["Lanzamiento", "La web publicada y las claves en tus manos.", 3],
      ["Mantenimiento, 30 días", "Un informe con lo revisado y lo pendiente.", 3]] }
  };
  var $ = function (s) { return document.querySelector(s); };
  var fases = $("#p-fases"), lineas = $("#p-lineas"), actual, horas, hasta;
  var euros = function (n) { var p = n.toFixed(2).split("."); return p[0].replace(/\B(?=(\d{3})+$)/g, ".") + (p[1] === "00" ? "" : "," + p[1]) + " €"; };
  function palotes(n) {
    var s = "", T = ["M4 3L3 25", "M10 2l.4 23", "M16 3l-.6 22", "M22 2l.4 23"];
    for (; n > 0; n -= 5) s += '<svg class="palotes" viewBox="0 0 28 28"><path d="' + T.slice(0, Math.min(n, 4)).join("") + '"/>' + (n >= 5 ? '<path class="quinta" d="M0 21L27 7"/>' : "") + "</svg>";
    return s;
  }
  function total() { return horas.reduce(function (a, h, i) { return i <= hasta ? a + h : a; }, 0); }
  function pinta() {
    var t = total(), base = t * actual.h, l = "";
    actual.f.forEach(function (f, i) {
      var li = fases.children[i], si = i <= hasta;
      li.classList.toggle("fuera", !si);
      li.querySelector("[type=checkbox]").checked = si;
      var r = li.querySelector("[type=range]"); r.disabled = !si; r.setAttribute("aria-valuetext", horas[i] + " horas, " + euros(horas[i] * actual.h));
      li.querySelector("output").textContent = horas[i] + " h";
      if (si) l += '<tr><th scope="row">' + f[0] + "</th><td>" + horas[i] + " h</td><td>" + euros(horas[i] * actual.h) + "</td></tr>";
    });
    lineas.innerHTML = '<tr><th scope="row">Primera conversación</th><td>30 min</td><td>Gratis</td></tr>' + l;
    $("#p-palotes").innerHTML = palotes(t);
    $("#p-horas").textContent = t + (t === 1 ? " hora" : " horas") + " a " + actual.h + " €";
    $("#p-total").textContent = $("#p-flota").textContent = euros(base);
    $("#p-iva").textContent = euros(Math.round(base * 121) / 100) + " con IVA";
  }
  function elige(k) {
    actual = P[k]; horas = actual.f.map(function (f) { return f[2]; }); hasta = horas.length - 1;
    fases.innerHTML = actual.f.map(function (f, i) {
      return '<li><label class="p-fase"><input type="checkbox" checked><span><strong>' + f[0] + "</strong>" + f[1] + '</span></label><div class="p-mando"><input type="range" min="1" max="' + f[2] * 3 + '" value="' + f[2] + '" aria-label="Horas de ' + f[0].toLowerCase() + '"><output></output></div></li>';
    }).join("");
    Array.prototype.forEach.call(fases.children, function (li, i) {
      li.querySelector("[type=range]").addEventListener("input", function () { horas[i] = +this.value; pinta(); });
      // Las fases van en orden: quitar una quita las siguientes; añadirla añade las anteriores
      li.querySelector("[type=checkbox]").addEventListener("change", function () { hasta = this.checked ? i : i - 1; pinta(); });
    });
    $("#p-caso").textContent = actual.caso; $("#p-nombre").textContent = actual.nombre;
    $("#p-sigue").textContent = "Desde el día 31, solo si quieres seguir: " + euros(actual.sigue) + " al mes (" + actual.sigueH + ").";
    pinta();
  }
  document.querySelectorAll("[name=proyecto]").forEach(function (r) { r.addEventListener("change", function () { elige(r.value); }); });
  $("#p-volver").addEventListener("click", function () { elige($("[name=proyecto]:checked").value); });
  $("#p-pedir").addEventListener("click", function () {
    $("#f-tarea").value = "Me interesa: " + actual.nombre.toLowerCase() + ". " + (hasta < 0 ? "De momento, solo la primera conversación." : "He calculado " + total() + " horas, " + euros(total() * actual.h) + " sin IVA, hasta la fase de " + actual.f[hasta][0].toLowerCase() + ".");
  });
  elige($("[name=proyecto]:checked").value);
})();
