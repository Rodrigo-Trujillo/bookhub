/* BookHub - panel administrativo */

const CLAVE_STORAGE = "bookhub_libros";
const CAMPOS_FORMULARIO = [
  "codigo", "titulo", "categoria", "precio", "stock",
  "stockMinimo", "autor", "editorial", "isbn", "anioPublicacion"
];

let libros = [];
let grafico = null;
let temporizadorMensaje = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0
});

/* ---------- Utilidades ---------- */

// Evita que el texto escrito por el usuario se interprete como HTML.
function escapar(valor) {
  return String(valor).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function normalizar(valor) {
  return String(valor).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Agotado: stock = 0 | Stock bajo: 0 < stock <= stockMinimo | Disponible: stock > stockMinimo
function calcularEstado(libro) {
  if (libro.stock === 0) return { texto: "Agotado", clase: "badge--out" };
  if (libro.stock <= libro.stockMinimo) return { texto: "Stock bajo", clase: "badge--low" };
  return { texto: "Disponible", clase: "badge--ok" };
}

function mostrarMensaje(texto, esError = false) {
  const elemento = $("#mensaje-estado");
  elemento.textContent = texto;
  elemento.classList.toggle("mensaje-estado--error", esError);
  clearTimeout(temporizadorMensaje);
  temporizadorMensaje = setTimeout(() => { elemento.textContent = ""; }, 6000);
}

/* ---------- Menú hamburguesa ---------- */

function iniciarMenuHamburguesa({ boton, menu, breakpoint = 1200 }) {
  const botonEl = document.querySelector(boton);
  const menuEl = document.querySelector(menu);
  if (!botonEl || !menuEl) return;

  const icono = botonEl.querySelector("[data-icono]");
  const esPequena = () => window.innerWidth < breakpoint;

  function abrir() {
    menuEl.classList.add("is-open");
    botonEl.setAttribute("aria-expanded", "true");
    botonEl.setAttribute("aria-label", "Cerrar menú");
    icono.textContent = "×";
  }

  function cerrar() {
    menuEl.classList.remove("is-open");
    botonEl.setAttribute("aria-expanded", "false");
    botonEl.setAttribute("aria-label", "Abrir menú");
    icono.textContent = "☰";
  }

  botonEl.addEventListener("click", () => {
    menuEl.classList.contains("is-open") ? cerrar() : abrir();
  });

  menuEl.addEventListener("click", (e) => {
    if (e.target.closest("a") && esPequena()) cerrar();
  });

  document.addEventListener("click", (e) => {
    if (!esPequena() || !menuEl.classList.contains("is-open")) return;
    if (!menuEl.contains(e.target) && !botonEl.contains(e.target)) cerrar();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuEl.classList.contains("is-open")) {
      cerrar();
      botonEl.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (!esPequena()) cerrar();
  });
}

/* ---------- Datos y persistencia ---------- */

// Consulta localStorage; si no hay datos guardados, carga libros.json.
async function cargarLibros() {
  try {
    const guardado = localStorage.getItem(CLAVE_STORAGE);
    if (guardado) {
      const datos = JSON.parse(guardado);
      if (Array.isArray(datos)) {
        libros = datos;
        return;
      }
    }
  } catch (error) {
    console.warn("No se pudo leer localStorage:", error);
  }

  try {
    const respuesta = await fetch("libros.json");
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    libros = await respuesta.json();

    const errores = validarLibros(libros);
    if (errores.length > 0) console.warn("El dataset tiene errores:", errores);

    guardarLibros();
  } catch (error) {
    libros = [];
    mostrarMensaje("No se pudo cargar libros.json. Abre el proyecto con Live Server.", true);
  }
}

// Serializa el arreglo y lo guarda en localStorage.
function guardarLibros() {
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(libros));
  } catch (error) {
    mostrarMensaje("No se pudieron guardar los cambios en el navegador.", true);
  }
}

/* ---------- Renderizado ---------- */

function renderizarLibros(lista) {
  const contenedor = $("#lista-libros");
  $("#estado-vacio").hidden = lista.length > 0;
  $("#contador").textContent = `Mostrando ${lista.length} de ${libros.length} libros`;

  contenedor.innerHTML = lista.map((libro) => {
    const estado = calcularEstado(libro);
    const titulo = escapar(libro.titulo);
    return `
      <li>
        <article class="libro-card-admin${libro.activo ? "" : " is-inactivo"}">
          <div class="libro-top">
            <span class="tag">${escapar(libro.categoria)}</span>
            <span class="badge ${estado.clase}">${estado.texto}</span>
          </div>
          <h3>${titulo}</h3>
          <p class="libro-autor">${escapar(libro.autor)} · ${escapar(libro.editorial)}</p>
          <dl class="libro-datos">
            <div><dt>Año</dt><dd>${libro.anioPublicacion}</dd></div>
            <div><dt>Precio</dt><dd>${formatoCOP.format(libro.precio)}</dd></div>
            <div><dt>Stock</dt><dd>${libro.stock}</dd></div>
            <div><dt>ISBN</dt><dd>${escapar(libro.isbn)}</dd></div>
          </dl>
          ${libro.activo ? "" : '<p class="libro-inactivo">Inactivo</p>'}
          <div class="acciones">
            <button class="btn btn-secondary btn-small" type="button" data-accion="editar" data-id="${libro.id}" aria-label="Editar ${titulo}">Editar</button>
            <button class="btn btn-peligro btn-small" type="button" data-accion="eliminar" data-id="${libro.id}" aria-label="Eliminar ${titulo}">Eliminar</button>
          </div>
        </article>
      </li>`;
  }).join("");
}

function renderizarTabla(lista) {
  $("#tabla-body").innerHTML = lista.map((libro) => {
    const estado = calcularEstado(libro);
    const titulo = escapar(libro.titulo);
    return `
      <tr>
        <td>${escapar(libro.codigo)}</td>
        <td>${titulo}</td>
        <td>${escapar(libro.categoria)}</td>
        <td class="num">${formatoCOP.format(libro.precio)}</td>
        <td class="num">${libro.stock}</td>
        <td>${escapar(libro.autor)}</td>
        <td><span class="badge ${estado.clase}">${estado.texto}</span></td>
        <td class="acciones">
          <button class="btn btn-secondary btn-small" type="button" data-accion="editar" data-id="${libro.id}" aria-label="Editar ${titulo}">Editar</button>
          <button class="btn btn-peligro btn-small" type="button" data-accion="eliminar" data-id="${libro.id}" aria-label="Eliminar ${titulo}">Eliminar</button>
        </td>
      </tr>`;
  }).join("");
}

/* ---------- Búsqueda y filtros ---------- */

// Siempre parte del arreglo original, así no se pierden registros al cambiar un criterio.
function filtrarLibros() {
  const texto = normalizar($("#buscar").value.trim());
  const categoria = $("#filtro-categoria").value;
  const editorial = $("#filtro-editorial").value;
  const estado = $("#filtro-estado").value;

  const resultado = libros.filter((libro) => {
    const coincideTexto = !texto || [libro.titulo, libro.autor, libro.editorial, libro.isbn]
      .some((campo) => normalizar(campo).includes(texto));
    const coincideCategoria = !categoria || libro.categoria === categoria;
    const coincideEditorial = !editorial || libro.editorial === editorial;
    const coincideEstado = !estado || calcularEstado(libro).texto === estado;
    return coincideTexto && coincideCategoria && coincideEditorial && coincideEstado;
  });

  renderizarLibros(resultado);
  renderizarTabla(resultado);
}

function poblarCategorias() {
  const opciones = CATEGORIAS_VALIDAS
    .map((c) => `<option value="${escapar(c)}">${escapar(c)}</option>`).join("");
  $("#filtro-categoria").insertAdjacentHTML("beforeend", opciones);
  $("#f-categoria").innerHTML = opciones;
}

function poblarEditoriales() {
  const select = $("#filtro-editorial");
  const actual = select.value;
  const editoriales = [...new Set(libros.map((l) => l.editorial))]
    .sort((a, b) => a.localeCompare(b, "es"));
  select.innerHTML = '<option value="">Todas</option>' +
    editoriales.map((e) => `<option value="${escapar(e)}">${escapar(e)}</option>`).join("");
  select.value = editoriales.includes(actual) ? actual : "";
}

/* ---------- KPI, alertas y gráfico ---------- */

function actualizarKPIs() {
  const activos = libros.filter((l) => l.activo);
  const bajos = activos.filter((l) => l.stock <= l.stockMinimo);
  const valor = activos.reduce((total, l) => total + l.precio * l.stock, 0);

  $("#kpi-registrados").textContent = activos.length;
  $("#kpi-bajo").textContent = bajos.length;
  $("#kpi-valor").textContent = formatoCOP.format(valor);

  const alertas = [...bajos].sort((a, b) => a.stock - b.stock);
  $("#lista-alertas").innerHTML = alertas.length === 0
    ? "<li>No hay alertas: todo el inventario está por encima del mínimo.</li>"
    : alertas.map((l) => {
        const detalle = l.stock === 0 ? "agotado, sin unidades" : `quedan ${l.stock} (mínimo ${l.stockMinimo})`;
        return `<li><strong>${escapar(l.titulo)}</strong> (${escapar(l.codigo)}): ${detalle}.</li>`;
      }).join("");
}

function actualizarGrafico() {
  const aviso = $("#grafico-aviso");
  if (typeof Chart === "undefined") {
    aviso.hidden = false;
    return;
  }
  aviso.hidden = true;

  const valores = CATEGORIAS_VALIDAS.map((c) => libros.filter((l) => l.categoria === c).length);

  if (grafico) {
    grafico.data.datasets[0].data = valores;
    grafico.update();
    return;
  }

  grafico = new Chart($("#grafico-categorias"), {
    type: "bar",
    data: {
      labels: CATEGORIAS_VALIDAS,
      datasets: [{ label: "Libros", data: valores, backgroundColor: "#1F5D50", borderRadius: 6 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });
}

function refrescarTodo() {
  poblarEditoriales();
  filtrarLibros();
  actualizarKPIs();
  actualizarGrafico();
}

/* ---------- Modal y CRUD ---------- */

function siguienteCodigo() {
  const maximo = libros.reduce((m, l) => Math.max(m, Number(String(l.codigo).replace(/\D/g, "")) || 0), 0);
  return "LIB" + String(maximo + 1).padStart(3, "0");
}

function limpiarErrores() {
  $("#form-errores").textContent = "";
  $$("[data-error-for]").forEach((p) => { p.textContent = ""; });
  $$("#form-libro [aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
}

// Sin id abre el formulario vacío (crear); con id precarga el libro (editar).
function abrirModal(id = null) {
  const formulario = $("#form-libro");
  const libro = id === null ? null : libros.find((l) => l.id === id);

  limpiarErrores();
  formulario.reset();
  formulario.dataset.id = libro ? String(libro.id) : "";
  $("#modal-titulo").textContent = libro ? "Editar libro" : "Agregar libro";

  if (libro) {
    CAMPOS_FORMULARIO.forEach((campo) => { $(`#f-${campo}`).value = libro[campo]; });
    $("#f-activo").checked = libro.activo;
  } else {
    $("#f-codigo").value = siguienteCodigo();
    $("#f-activo").checked = true;
  }

  $("#modal-libro").showModal();
}

function leerFormulario() {
  const texto = (campo) => $(`#f-${campo}`).value.trim();
  const numero = (campo) => (texto(campo) === "" ? NaN : Number(texto(campo)));
  return {
    codigo: texto("codigo").toUpperCase(),
    titulo: texto("titulo"),
    categoria: texto("categoria"),
    precio: numero("precio"),
    stock: numero("stock"),
    stockMinimo: numero("stockMinimo"),
    autor: texto("autor"),
    editorial: texto("editorial"),
    isbn: texto("isbn"),
    anioPublicacion: numero("anioPublicacion"),
    activo: $("#f-activo").checked
  };
}

function mostrarErroresFormulario(errores) {
  let primerInvalido = null;
  errores.forEach(({ campo, descripcion }) => {
    const mensaje = document.querySelector(`[data-error-for="${campo}"]`);
    const input = document.getElementById(`f-${campo}`);
    if (mensaje && input) {
      mensaje.textContent = descripcion;
      input.setAttribute("aria-invalid", "true");
      primerInvalido = primerInvalido || input;
    } else {
      $("#form-errores").textContent += `${descripcion} `;
    }
  });
  if (primerInvalido) primerInvalido.focus();
}

// Valida con validarLibros(), agrega o actualiza, persiste y vuelve a renderizar.
function guardarLibro(evento) {
  evento.preventDefault();
  limpiarErrores();

  const idTexto = $("#form-libro").dataset.id;
  const esEdicion = idTexto !== "";
  const idLibro = esEdicion ? Number(idTexto) : Math.max(0, ...libros.map((l) => l.id)) + 1;
  const candidato = { id: idLibro, ...leerFormulario() };

  // El candidato va al final para que los duplicados (ISBN, código) se le atribuyan a él.
  const otros = libros.filter((l) => l.id !== idLibro);
  const errores = validarLibros([...otros, candidato]).filter((e) => e.indice === otros.length);
  if (errores.length > 0) {
    mostrarErroresFormulario(errores);
    return;
  }

  libros = esEdicion
    ? libros.map((l) => (l.id === idLibro ? candidato : l))
    : [...libros, candidato];

  guardarLibros();
  refrescarTodo();
  $("#modal-libro").close();
  mostrarMensaje(`Libro «${candidato.titulo}» ${esEdicion ? "actualizado" : "agregado"}.`);
}

function eliminarLibro(id) {
  const libro = libros.find((l) => l.id === id);
  if (!libro) return;
  if (!window.confirm(`¿Eliminar «${libro.titulo}»? Esta acción no se puede deshacer.`)) return;

  libros = libros.filter((l) => l.id !== id);
  guardarLibros();
  refrescarTodo();
  mostrarMensaje(`Libro «${libro.titulo}» eliminado.`);
}

/* ---------- Eventos e inicio ---------- */

function registrarEventos() {
  $("#buscar").addEventListener("input", filtrarLibros);
  ["#filtro-categoria", "#filtro-editorial", "#filtro-estado"]
    .forEach((selector) => $(selector).addEventListener("change", filtrarLibros));

  $("#filtros").addEventListener("submit", (e) => e.preventDefault());
  $("#btn-limpiar").addEventListener("click", () => {
    $("#filtros").reset();
    filtrarLibros();
  });

  // Un solo listener para todos los botones Agregar / Editar / Eliminar.
  document.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-accion]");
    if (!boton) return;
    const id = Number(boton.dataset.id);
    if (boton.dataset.accion === "agregar") abrirModal();
    if (boton.dataset.accion === "editar") abrirModal(id);
    if (boton.dataset.accion === "eliminar") eliminarLibro(id);
  });

  const modal = $("#modal-libro");
  $("#form-libro").addEventListener("submit", guardarLibro);
  $("[data-cerrar]").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

  $("#btn-restablecer").addEventListener("click", () => {
    if (!window.confirm("¿Restablecer los datos de ejemplo? Se perderán tus cambios.")) return;
    localStorage.removeItem(CLAVE_STORAGE);
    window.location.reload();
  });
}

async function iniciar() {
  iniciarMenuHamburguesa({ boton: "#menu-toggle", menu: "#sidebar", breakpoint: 1200 });
  poblarCategorias();
  registrarEventos();
  await cargarLibros();
  refrescarTodo();
}

iniciar();