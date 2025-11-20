import {
    CrearGasto,
    anyadirGasto,
    borrarGasto,
    listarGastos,
    calcularTotalGastos
} from "./gestionPresupuesto.js";

// CAPAS DEL HTML
const contenedorFormulario = document.getElementById("formularioGasto");
const contenedorListado = document.getElementById("listadoGastos");
const contenedorTotal = document.getElementById("totalGastos");

// ---------------------------------------------------------
// CREAR FORMULARIO DESDE JS
// ---------------------------------------------------------

function crearFormulario() {
    const form = document.createElement("form");

    form.innerHTML = `
        <h2>Nuevo Gasto</h2>
        <label>Descripción:</label><br>
        <input type="text" name="descripcion" required><br><br>

        <label>Valor (€):</label><br>
        <input type="number" name="valor" min="0" required><br><br>

        <label>Fecha:</label><br>
        <input type="datetime-local" name="fecha" required><br><br>

        <label>Etiquetas (separadas por comas):</label><br>
        <input type="text" name="etiquetas"><br><br>

        <button type="submit">Añadir gasto</button>
    `;

    // Manejar envío del formulario
    form.addEventListener("submit", function (event) {
        event.preventDefault(); // evita recargar página

        const descripcion = form.descripcion.value;
        const valor = form.valor.value;
        const fecha = form.fecha.value;
        const etiquetas = form.etiquetas.value
            ? form.etiquetas.value.split(",").map(e => e.trim())
            : [];

        const gasto = new CrearGasto(descripcion, valor, fecha, ...etiquetas);

        anyadirGasto(gasto);
        pintarGastos();
        form.reset();
    });

    contenedorFormulario.appendChild(form);
}

// ---------------------------------------------------------
// MOSTRAR TOTAL DE GASTOS
// ---------------------------------------------------------
function pintarTotal() {
    const total = calcularTotalGastos();
    contenedorTotal.innerHTML = `<h2>Total de gastos: ${total} €</h2>`;
}

// ---------------------------------------------------------
// LISTADO DE GASTOS
// ---------------------------------------------------------
function pintarGastos() {
    const gastos = listarGastos();
    contenedorListado.innerHTML = "<h2>Listado de gastos</h2>";

    if (gastos.length === 0) {
        contenedorListado.innerHTML += "<p>No hay gastos registrados.</p>";
        pintarTotal();
        return;
    }

    const lista = document.createElement("div");

    gastos.forEach(gasto => {
        const item = document.createElement("div");
        item.style.border = "1px solid black";
        item.style.margin = "10px";
        item.style.padding = "10px";

        // Usamos tu método EXACTO mostrarGastoCompleto()
        const texto = gasto.mostrarGastoCompleto().replace(/\n/g, "<br>");

        item.innerHTML = `
            <div>${texto}</div>
            <button data-id="${gasto.id}" class="btn-borrar">Borrar</button>
        `;

        lista.appendChild(item);
    });

    contenedorListado.appendChild(lista);

    // Eventos de borrar
    document.querySelectorAll(".btn-borrar").forEach(btn => {
        btn.addEventListener("click", function () {
            const id = Number(this.getAttribute("data-id"));
            if (confirm("¿Seguro que quieres borrar este gasto?")) {
                borrarGasto(id);
                pintarGastos();
            }
        });
    });

    pintarTotal();
}

// ---------------------------------------------------------
// EJECUCIÓN INICIAL
// ---------------------------------------------------------

crearFormulario();
pintarGastos();

console.log("Interfaz web cargada correctamente");
