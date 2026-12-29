let datosGlobales = null;

async function iniciarCatalogo() {
  try {
    const respuesta = await fetch("data/productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");

    datosGlobales = await respuesta.json();
    renderizarNegocio(datosGlobales.negocio);
    renderizarCategorias(datosGlobales.productos);
    renderizarProductos(datosGlobales.productos, datosGlobales.negocio);
  } catch (error) {
    console.error(error);
    document.getElementById("lista-productos").innerHTML = `
      <div class="col-12 text-center py-5">
        <p class="text-danger fw-bold">Error al cargar el catálogo.</p>
        <p class="text-muted small">Si lo abrís con doble clic (file://), usá Live Server en VS Code o subilo a un hosting estático.</p>
      </div>`;
  }
}

function renderizarNegocio(negocio) {
  document.title = `${negocio.nombre} | Catálogo Digital`;
  document.getElementById("nombre-negocio").textContent = negocio.nombre;
  document.getElementById("eslogan-negocio").textContent = negocio.eslogan;
  document.getElementById("direccion-negocio").textContent = negocio.direccion;
  document.getElementById("horario-negocio").textContent = negocio.horario;

  const linkGeneral = `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(
    "Hola! Vengo del catálogo web y quiero hacer una consulta."
  )}`;
  document.getElementById("btn-wsp-header").href = linkGeneral;
}

function renderizarCategorias(productos) {
  const contenedor = document.getElementById("filtros-categorias");
  const categorias = ["Todos", ...new Set(productos.map((p) => p.categoria))];

  contenedor.innerHTML = categorias
    .map(
      (cat, idx) => `
      <button type="button" 
              class="btn btn-outline-primary btn-sm rounded-pill px-3 btn-categoria ${idx === 0 ? "active" : ""}" 
              data-categoria="${cat}">
        ${cat}
      </button>`
    )
    .join("");

  contenedor.querySelectorAll(".btn-categoria").forEach((btn) => {
    btn.addEventListener("click", () => {
      contenedor.querySelectorAll(".btn-categoria").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const seleccionada = btn.dataset.categoria;
      const filtrados =
        seleccionada === "Todos"
          ? datosGlobales.productos
          : datosGlobales.productos.filter((p) => p.categoria === seleccionada);

      renderizarProductos(filtrados, datosGlobales.negocio);
    });
  });
}

function renderizarProductos(productos, negocio) {
  const contenedor = document.getElementById("lista-productos");

  if (!productos.length) {
    contenedor.innerHTML = `<div class="col-12 text-center py-4 text-muted">No hay productos en esta categoría.</div>`;
    return;
  }

  contenedor.innerHTML = productos
    .filter((p) => p.disponible)
    .map((producto) => {
      const precioFormateado = producto.precio.toLocaleString("es-AR");
      const textoWsp = `${negocio.mensajeSaludo} *${producto.nombre}* (${negocio.moneda}${precioFormateado})`;
      const urlWsp = `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(textoWsp)}`;

      return `
        <div class="col-12 col-sm-6 col-lg-4">
          <div class="card card-producto shadow-sm h-100">
            <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy">
            <div class="card-body d-flex flex-column">
              <div class="mb-2">
                <span class="badge bg-light text-secondary border">${producto.categoria}</span>
              </div>
              <h5 class="card-title fw-bold mb-1">${producto.nombre}</h5>
              <p class="card-text text-muted small flex-grow-1">${producto.descripcion}</p>
              <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                <span class="precio-tag">${negocio.moneda}${precioFormateado}</span>
                <a href="${urlWsp}" target="_blank" rel="noopener" class="btn btn-wsp btn-sm rounded-pill px-3">
                  Pedir por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>`;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", iniciarCatalogo);