// El contenido editable (contacto, servicios, trabajos, testimonios y preguntas)
// está en data/config.json. Este archivo lo carga y lo muestra en la página.

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// Evita que caracteres como < o " en el JSON dañen la página
const esc = (texto) => String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/* ===== Plantillas ===== */
const tarjetaServicio = (s) => `
  <article class="service-card reveal">
    <div class="service-icon"><i class="${esc(s.icono)}"></i></div>
    <h3>${esc(s.titulo)}</h3>
    <p>${esc(s.descripcion)}</p>
    <div class="price">
      ${s.precio === "A cotizar"
        ? `<small>Precio</small><span class="tag">A cotizar</span>`
        : `<small>Desde</small><strong>${esc(s.precio)}</strong>`}
    </div>
    <a class="btn btn-whatsapp" data-wa="${esc(s.mensaje)}"><i class="fa-brands fa-whatsapp"></i> Cotizar por WhatsApp</a>
  </article>`;

const tarjetaTrabajo = (t, i) => `
  <figure class="gallery-item reveal">
    <div class="gallery-media">
      <img src="${esc(t.foto)}" alt="${esc(t.titulo)}" loading="lazy">
      <div class="placeholder"><i class="fa-regular fa-image"></i><span>Foto del trabajo ${i + 1}</span><code>${esc(t.foto)}</code></div>
    </div>
    <figcaption><strong>${esc(t.titulo)}</strong><span>${esc(t.lugar)}</span></figcaption>
  </figure>`;

const tarjetaTestimonio = (t) => `
  <article class="testimonial reveal">
    ${t.ejemplo ? `<span class="example-badge">Ejemplo</span>` : ""}
    <div class="stars">${`<i class="fa-solid fa-star"></i>`.repeat(5)}</div>
    <blockquote>“${esc(t.texto)}”</blockquote>
    <div class="testimonial-author">
      <div class="avatar">${esc(t.nombre.split(" ").map((p) => p[0]).slice(0, 2).join(""))}</div>
      <div><strong>${esc(t.nombre)}</strong><span>${esc(t.detalle)}</span></div>
    </div>
  </article>`;

const itemPregunta = (p) => `
  <div class="faq-item reveal">
    <button class="faq-question" aria-expanded="false">${esc(p.pregunta)} <i class="fa-solid fa-plus"></i></button>
    <div class="faq-answer"><p>${esc(p.respuesta)}</p></div>
  </div>`;

/* ===== Contenido desde el JSON ===== */
function mostrarContenido({ empresa, servicios, trabajos, testimonios, preguntas }) {
  $("#listaServicios").innerHTML = servicios.map(tarjetaServicio).join("");
  $("#listaTrabajos").innerHTML = trabajos.map(tarjetaTrabajo).join("");
  $("#listaTestimonios").innerHTML = testimonios.map(tarjetaTestimonio).join("");
  $("#listaPreguntas").innerHTML = preguntas.map(itemPregunta).join("");
  $("#servicio").insertAdjacentHTML("beforeend",
    servicios.map((s) => `<option>${esc(s.titulo)}</option>`).join(""));

  // Datos de contacto: data-campo cambia el texto y data-enlace cambia el href
  const enlaces = {
    whatsapp: `https://wa.me/${empresa.whatsapp}`,
    correo: `mailto:${empresa.correo}`,
    instagram: empresa.instagram,
    facebook: empresa.facebook,
  };
  $$("[data-campo]").forEach((el) => { el.textContent = empresa[el.dataset.campo]; });
  $$("[data-enlace]").forEach((el) => { el.href = enlaces[el.dataset.enlace]; });
  $("#waFlotante").dataset.wa = empresa.mensajeGeneral;

  if (empresa.enlacePago) {
    $("#pagoEnLinea").href = empresa.enlacePago;
    $("#pagoEnLinea").hidden = false;
  }
}

/* ===== WhatsApp ===== */
const enlaceWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

function activarBotonesWhatsApp(numero) {
  $$("[data-wa]").forEach((el) => {
    el.href = enlaceWhatsApp(numero, el.dataset.wa);
    el.target = "_blank";
    el.rel = "noopener";
  });
}

function activarFormulario(numero) {
  const form = $("#quoteForm");

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const nombre = form.nombre.value.trim();
    const telefono = form.telefono.value.trim();
    const servicio = form.servicio.value;
    const mensaje = form.mensaje.value.trim();

    const revisiones = [
      [form.nombre, nombre.length >= 2],
      [form.telefono, telefono.replace(/\D/g, "").length >= 7],
      [form.servicio, servicio !== ""],
    ];
    revisiones.forEach(([campo, valido]) => campo.closest(".field").classList.toggle("invalid", !valido));
    const primerError = revisiones.find(([, valido]) => !valido);
    if (primerError) { primerError[0].focus(); return; }

    let texto = `Hola ARKHYON, quiero cotizar: ${servicio}.\n\n*Nombre:* ${nombre}\n*Teléfono:* ${telefono}`;
    if (mensaje) texto += `\n*Mensaje:* ${mensaje}`;
    window.open(enlaceWhatsApp(numero, texto), "_blank", "noopener");
  });

  form.querySelectorAll("input, select").forEach((campo) =>
    campo.addEventListener("input", () => campo.closest(".field").classList.remove("invalid")));
}

/* ===== Pago con llave Nequi ===== */
function activarCopiarLlave() {
  const boton = $("#copiarLlave");
  boton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($('[data-campo="nequi"]').textContent);
      boton.textContent = "Llave copiada";
    } catch {
      boton.textContent = "Cópiela manualmente";
    }
  });
}

/* ===== Interfaz ===== */
function activarMenu() {
  const nav = $("#nav");
  const boton = $("#menuToggle");
  const cambiar = (abierto) => {
    nav.classList.toggle("open", abierto);
    boton.setAttribute("aria-expanded", abierto);
    boton.innerHTML = `<i class="fa-solid ${abierto ? "fa-xmark" : "fa-bars"}"></i>`;
  };
  boton.addEventListener("click", () => cambiar(!nav.classList.contains("open")));

  // Resaltar en el menú la sección visible
  const links = [...nav.querySelectorAll("a")];
  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach((e) =>
      links.forEach((l) => l.classList.toggle("active", l.hash === `#${e.target.id}`)));
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((l) => {
    l.addEventListener("click", () => cambiar(false));
    observador.observe($(l.hash));
  });
}

function activarGaleria() {
  // Si la foto no existe, mostrar el marcador
  $$(".gallery-media img").forEach((img) => {
    const marcador = () => { img.style.display = "none"; img.parentElement.classList.add("no-img"); };
    img.addEventListener("error", marcador);
    if (img.complete && img.naturalWidth === 0) marcador();
  });
}

function activarPreguntas() {
  const cambiar = (item, abierto) => {
    const respuesta = item.querySelector(".faq-answer");
    item.classList.toggle("open", abierto);
    item.querySelector(".faq-question").setAttribute("aria-expanded", abierto);
    respuesta.style.maxHeight = abierto ? `${respuesta.scrollHeight}px` : null;
  };
  $$(".faq-item").forEach((item) => {
    item.querySelector(".faq-question").addEventListener("click", () => {
      const abrir = !item.classList.contains("open");
      $$(".faq-item.open").forEach((otro) => cambiar(otro, false));
      if (abrir) cambiar(item, true);
    });
  });
}

function activarAnimaciones() {
  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach((e) => {
      e.target.classList.add("visible");
      observador.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((el) => observador.observe(el));
}

/* ===== Inicio ===== */
async function iniciar() {
  let numero = "573225241606"; // respaldo si no se puede leer el JSON
  try {
    const respuesta = await fetch("data/config.json");
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = await respuesta.json();
    mostrarContenido(datos);
    numero = datos.empresa.whatsapp;
  } catch (error) {
    console.error("No se pudo cargar data/config.json:", error);
    $("#avisoDatos").hidden = false;
    // Sin lista de servicios, el formulario debe poder enviarse igual
    $("#servicio").insertAdjacentHTML("beforeend", "<option>Servicios tecnológicos</option>");
  }

  activarBotonesWhatsApp(numero);
  activarFormulario(numero);
  activarMenu();
  activarCopiarLlave();
  activarGaleria();
  activarPreguntas();
  activarAnimaciones();
  $("#year").textContent = new Date().getFullYear();
}

iniciar();
