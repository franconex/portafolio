const raiz = document.documentElement;
let quieto = false;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const visibles = new Set();

/* Todo se mueve siempre, también con ahorro de batería. Solo se detiene con el botón. */
const botonMov = $("#movimiento");
botonMov.addEventListener("click", () => {
  quieto = !quieto;
  raiz.classList.toggle("quieto", quieto);
  botonMov.textContent = quieto ? "Activar animaciones" : "Pausar animaciones";
});

/* Entradas al bajar y registro de qué secciones se ven */
const entra = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("visto"); entra.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" });
$$("[data-sube]").forEach((el) => entra.observe(el));
const mira = new IntersectionObserver((es) => es.forEach((e) => visibles[e.isIntersecting ? "add" : "delete"](e.target)));
const portada = $(".portada"), carrusel = $("#carrusel"), ruta = $("#ruta"), pila = $(".pila");
[portada, carrusel, ruta, pila].forEach((el) => mira.observe(el));

/* Habilidad que se está leyendo */
const foco = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("foco", e.isIntersecting)), { rootMargin: "-38% 0px -50% 0px" });
$$(".lista li").forEach((el) => foco.observe(el));

/* Nombre: las letras se ensanchan cerca del cursor y las demás ceden espacio */
const nombre = $(".nombre");
nombre.textContent = "";
const letras = [..."Franco Ruiz"].map((c, i) => {
  const s = document.createElement("span");
  s.textContent = c; s.style.setProperty("--i", i); s.ariaHidden = "true";
  nombre.append(s);
  return { s, w: 84 };
});
const raton = { x: 0, y: 0, dentro: false };
portada.addEventListener("pointermove", (e) => { raton.x = e.clientX / innerWidth; raton.y = e.clientY / innerHeight; raton.dentro = true; });
["pointerup", "pointercancel"].forEach((n) => portada.addEventListener(n, (e) => { if (e.pointerType !== "mouse") raton.dentro = false; }));
portada.addEventListener("pointerleave", () => { raton.dentro = false; });
const foto = $(".foto img");
let fx = 0;
function moverNombre(t) {
  const centro = raton.dentro ? raton.x : .5 + .5 * Math.sin(t / 1500);
  const fuerza = letras.map((_, i) => Math.exp(-(((i + .5) / letras.length - centro) ** 2) / .022));
  const media = fuerza.reduce((a, b) => a + b) / letras.length;
  letras.forEach((l, i) => {
    l.w += (84 + (innerWidth < 861 ? 66 : 52) * (fuerza[i] - media) - l.w) * .1;
    l.s.style.fontStretch = l.w.toFixed(1) + "%";
  });
  fx += ((raton.dentro ? raton.x - .5 : 0) - fx) * .07;
  foto.style.transform = `translate(${(-fx * 46).toFixed(1)}px, ${(scrollY * .12).toFixed(1)}px)`;
}

/* Palabra que cambia en la portada */
const giro = $("#giro"), oficios = ["sistemas web", "bases de datos", "paneles en vivo", "con agentes de IA"];
let oficio = 0;
setInterval(() => {
  if (quieto || document.hidden || !visibles.has(portada)) return;
  const sale = giro.lastElementChild, nueva = document.createElement("span");
  oficio = (oficio + 1) % oficios.length;
  nueva.textContent = oficios[oficio];
  giro.append(nueva);
  const op = { duration: 600, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" };
  nueva.animate([{ transform: "translateY(110%)" }, { transform: "none" }], op);
  sale.animate([{ transform: "none" }, { transform: "translateY(-110%)" }], op).onfinish = () => sale.remove();
}, 2600);

/* Carrusel: anillo que gira solo, se arrastra y se puede manejar con botones o flechas */
const fichas = $$("#fichas li"), N = fichas.length;
let pos = 0, meta = null, impulso = 0, arrastre = null, actual = -1, espera = 0;
const vuelta = (n) => ((n % N) + N) % N;
function pintarAnillo() {
  const ancho = carrusel.clientWidth, radio = Math.min(ancho * .47, 680), lado = fichas[0].offsetWidth;
  fichas.forEach((f, i) => {
    const a = ((i - pos) / N) * Math.PI * 2, z = (Math.cos(a) + 1) / 2;
    f.style.transform = `translate(${Math.sin(a) * radio}px, ${(z - .5) * lado * .42}px) rotate(${Math.sin(a) * 9}deg) scale(${.25 + z * .87})`;
    f.style.zIndex = Math.round(z * 100);
    f.style.opacity = Math.max(0, Math.min(1, (z - .2) * 4));
  });
  const frente = vuelta(Math.round(pos));
  if (frente === actual) return;
  actual = frente;
  const d = $("#detalle");
  d.querySelector(".cual").textContent = fichas[frente].querySelector("span").textContent;
  d.querySelector(".uso").textContent = fichas[frente].dataset.uso;
  d.classList.remove("cambia"); void d.offsetWidth; d.classList.add("cambia");
}
function moverAnillo(t, dt) {
  if (arrastre) return;
  if (Math.abs(impulso) > .15) { pos += impulso * dt; impulso *= Math.exp(-3 * dt); meta = null; espera = t + 2500; }
  else {
    if (meta === null) meta = Math.round(pos);
    pos += (meta - pos) * (1 - Math.exp(-7 * dt));
    if (!quieto && t > espera && !carrusel.matches(":focus-visible")) { meta++; espera = t + 2300; }
  }
  pintarAnillo();
}
function girar(n) {
  impulso = 0; meta = (meta ?? Math.round(pos)) + n; espera = performance.now() + 5000;
  if (quieto) { pos = meta; pintarAnillo(); }
}
$("#anterior").onclick = () => girar(-1);
$("#siguiente").onclick = () => girar(1);
carrusel.addEventListener("keydown", (e) => {
  const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (n) { e.preventDefault(); girar(n); }
});
carrusel.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  arrastre = { x: e.clientX, x0: e.clientX, t: e.timeStamp }; impulso = 0; carrusel.setPointerCapture(e.pointerId);
});
carrusel.addEventListener("pointermove", (e) => {
  if (!arrastre) return;
  const paso = -(e.clientX - arrastre.x) / Math.min(carrusel.clientWidth * .25, 340);
  impulso = .6 * impulso + .4 * paso / Math.max((e.timeStamp - arrastre.t) / 1000, .004);
  arrastre.x = e.clientX; arrastre.t = e.timeStamp; pos += paso; pintarAnillo();
});
const soltar = (e) => {
  if (!arrastre) return;
  if (e.timeStamp - arrastre.t > 90 || quieto) impulso = 0;
  impulso = Math.max(-9, Math.min(9, impulso));
  const toque = Math.abs(e.clientX - arrastre.x0) < 6;
  arrastre = null; meta = Math.round(pos); espera = performance.now() + 4000;
  if (toque) { // tocar una ficha la trae al frente
    const f = document.elementsFromPoint(e.clientX, e.clientY).find((el) => fichas.includes(el));
    if (f) { let n = vuelta(fichas.indexOf(f) - Math.round(pos)); if (n > N / 2) n -= N; girar(n); }
  } else if (quieto) girar(0);
};
carrusel.addEventListener("pointerup", soltar);
carrusel.addEventListener("pointercancel", soltar);
addEventListener("resize", pintarAnillo);
pintarAnillo();

/* Cinta: copias para que no se corte en pantallas anchas */
const tira = $(".tira");
for (let i = 0; i < 2; i++) { const c = tira.cloneNode(true); c.ariaHidden = "true"; tira.after(c); }

/* Paneles apilados: el de atrás se encoge mientras el siguiente lo tapa */
const paneles = $$(".panel"), flota = $("[data-flota]");
const medirPaneles = () => paneles.forEach((p) => { p.style.top = Math.min(0, innerHeight - p.offsetHeight) + "px"; });
new ResizeObserver(medirPaneles).observe(pila);
addEventListener("resize", medirPaneles);
const inclina = $(".inclina"), tactil = matchMedia("(hover: none)");
function moverPaneles() {
  if (tactil.matches && !quieto) { // en el celular el panel se inclina al deslizar
    const r = inclina.getBoundingClientRect(), v = (r.top + r.height / 2) / innerHeight - .5;
    inclina.style.setProperty("--gx", Math.max(-1, Math.min(1, v * 1.8)));
    inclina.style.setProperty("--gy", Math.max(-1, Math.min(1, v * -1.4)));
  }
  paneles.forEach((p, i) => {
    const sig = paneles[i + 1];
    if (!sig) return;
    const tapa = quieto ? 0 : Math.max(0, Math.min(1, 1 - sig.getBoundingClientRect().top / innerHeight));
    p.style.transform = tapa ? `scale(${1 - tapa * .08}) rotate(${-tapa * 1.5}deg)` : "";
  });
  const c = flota.parentElement.getBoundingClientRect();
  flota.style.transform = quieto ? "" : `translateY(${((c.top + c.height / 2) / innerHeight - .5) * 90}px) rotate(4deg)`;
}
inclina.addEventListener("pointermove", (e) => {
  if (quieto || tactil.matches) return;
  const r = inclina.getBoundingClientRect();
  inclina.style.setProperty("--gx", (e.clientX - r.left) / r.width - .5);
  inclina.style.setProperty("--gy", (e.clientY - r.top) / r.height - .5);
});
inclina.addEventListener("pointerleave", () => { if (tactil.matches) return; inclina.style.removeProperty("--gx"); inclina.style.removeProperty("--gy"); });

/* Un solo ciclo para todo lo que se mueve; solo trabaja en lo que se ve */
let antes = performance.now();
requestAnimationFrame(function ciclo(t) {
  const dt = Math.min((t - antes) / 1000, .05); antes = t;
  if (!quieto && visibles.has(portada)) moverNombre(t);
  if (!quieto && visibles.has(carrusel)) moverAnillo(t, dt);
  if (visibles.has(pila)) moverPaneles();
  requestAnimationFrame(ciclo);
});

/* Recorrido de una tarea entre los agentes y yo */
const pasos = $$("#ruta li"), estado = $("#estado");
const guion = [
  [0, "Regla: avisar si dos clases chocan"], [1, "El agente escribe la validación"],
  [2, "Falta el caso del docente en dos lugares. Vuelve al agente", "falla"],
  [1, "El agente corrige"], [2, "Revisión aprobada", "bien"], [3, "Las pruebas pasan. Listo", "bien"],
];
let escena = -1;
setInterval(() => {
  if (quieto || document.hidden || !visibles.has(ruta)) return;
  escena = (escena + 1) % guion.length;
  const [n, texto, clase] = guion[escena];
  pasos.forEach((p, i) => { p.className = i === n ? `activo ${clase || ""}` : ""; });
  estado.textContent = texto;
}, 2200);

/* Demo de Laboratorios: reglas de choque con datos de ejemplo */
{
  const bloques = ["07:30 a 10:30", "10:30 a 13:30", "13:30 a 16:00", "16:00 a 19:00", "19:00 a 22:00"];
  const ocupado = {
    "0-0": "Redes I", "0-1": "Ofimática", "0-3": "Base de Datos II", "1-1": "Estadística", "1-2": "Redes II",
    "2-0": "Diseño Web", "2-2": "Defensa de grado", "3-0": "Física I", "3-1": "Cálculo I", "3-2": "Algoritmos",
    "3-3": "Sistemas Operativos", "4-1": "Evento Fortinet", "4-3": "Contabilidad",
  };
  const grilla = $("#grilla"), aviso = $("#aviso");
  let puesta = null, choque = null;
  const elegir = (celda, b, l) => {
    choque?.classList.remove("choque"); choque = null;
    const materia = ocupado[`${b}-${l}`];
    if (materia) {
      choque = celda; void celda.offsetWidth; celda.classList.add("choque");
      const libres = [0, 1, 2, 3].filter((n) => !ocupado[`${b}-${n}`]).map((n) => `Lab ${n + 1}`);
      const texto = libres.length > 1 ? `${libres.slice(0, -1).join(", ")} y ${libres.at(-1)}` : libres[0];
      aviso.textContent = `Hay choque: el Lab ${l + 1} tiene ${materia} de ${bloques[b]}. ` + (texto ? `A esa hora puedes usar ${texto}.` : "A esa hora no queda ningún laboratorio libre.");
      return;
    }
    if (puesta) { puesta.classList.remove("puesta"); puesta.textContent = "Libre"; }
    puesta = celda; celda.classList.add("puesta"); celda.textContent = "Programación IV";
    aviso.textContent = `Clase asignada: Programación IV en el Lab ${l + 1}, de ${bloques[b]}.`;
  };
  bloques.forEach((hora, b) => {
    const fila = grilla.insertRow(), th = document.createElement("th");
    th.scope = "row"; th.textContent = hora; fila.append(th);
    for (let l = 0; l < 4; l++) {
      const materia = ocupado[`${b}-${l}`], boton = document.createElement("button");
      boton.type = "button"; boton.className = materia ? "celda" : "celda libre"; boton.textContent = materia || "Libre";
      boton.addEventListener("click", () => elegir(boton, b, l));
      fila.insertCell().append(boton);
    }
  });
}
