(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };

  // Portada: cada papel se sella con un clic y, con ratón, también se puede arrastrar
  var mesa = $("#mesa"), papeles = Array.prototype.slice.call(document.querySelectorAll(".papelito")), encima = 1;
  var hechas = function () { return papeles.filter(function (p) { return p.getAttribute("aria-pressed") === "true"; }); };
  function contar() {
    var n = hechas().length, todas = n === papeles.length;
    $("#mesa-cuenta").textContent = todas ? "Mesa despejada. ¿Por cuál empezamos?" : n + " de " + papeles.length + (n === 1 ? " sellada" : " selladas");
    $("#mesa-contar").hidden = !n; $("#mesa-otra").hidden = !todas;
    mesa.classList.toggle("ordenada", todas);
  }
  papeles.forEach(function (p) {
    var desde = null, movido = false;
    p.addEventListener("click", function () {
      if (movido) { movido = false; return; }
      p.setAttribute("aria-pressed", String(p.getAttribute("aria-pressed") !== "true"));
      p.querySelector(".p-cab").textContent = p.getAttribute("aria-pressed") === "true" ? "Hecha" : "Pendiente";
      p.style.zIndex = ++encima; contar();
    });
    p.addEventListener("pointerdown", function (e) {
      movido = false;
      if (e.pointerType !== "mouse" || e.button || mesa.classList.contains("ordenada")) return;
      desde = { x: e.clientX, y: e.clientY, l: p.offsetLeft, t: p.offsetTop };
    });
    p.addEventListener("pointermove", function (e) {
      if (!desde) return;
      var dx = e.clientX - desde.x, dy = e.clientY - desde.y;
      if (!movido && Math.abs(dx) + Math.abs(dy) < 7) return;
      if (!movido) { movido = true; p.setPointerCapture(e.pointerId); p.classList.add("arrastra"); p.style.zIndex = ++encima; }
      var c = p.parentNode;
      p.style.setProperty("--x", Math.min(c.clientWidth - p.offsetWidth, Math.max(0, desde.l + dx)) / c.clientWidth * 100 + "%");
      p.style.setProperty("--y", Math.min(c.clientHeight - p.offsetHeight, Math.max(0, desde.t + dy)) / c.clientHeight * 100 + "%");
    });
    ["pointerup", "pointercancel"].forEach(function (t) { p.addEventListener(t, function () { desde = null; p.classList.remove("arrastra"); }); });
  });
  $("#mesa-otra").addEventListener("click", function () {
    papeles.forEach(function (p) { p.setAttribute("aria-pressed", "false"); p.querySelector(".p-cab").textContent = "Pendiente"; p.style.zIndex = ""; });
    contar(); papeles[0].focus();
  });
  $("#mesa-contar").addEventListener("click", function () {
    $("#f-tarea").value = "Me quitaría de encima: " + hechas().map(function (p) { return p.dataset.tarea.toLowerCase(); }).join("; ") + ".";
  });

  // Interruptor: las hojas se dan la vuelta
  var palanca = $("#palanca");
  palanca.addEventListener("click", function () {
    var si = palanca.getAttribute("aria-checked") !== "true";
    palanca.setAttribute("aria-checked", String(si)); $("#hojas").classList.toggle("vuelta", si);
  });
})();
