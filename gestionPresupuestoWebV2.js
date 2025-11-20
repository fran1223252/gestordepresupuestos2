// gestionPresupuestoWebV2.js
import {
  CrearGasto,
  listarGastos,
  anyadirGasto,
  borrarGasto,
  calcularTotalGastos,
  mostrarPresupuesto,
  actualizarPresupuesto
} from './gestionPresupuesto.js';

/*
  Componente <mi-gasto>
  - usa la plantilla #tpl-mi-gasto definida en el HTML
  - utiliza Shadow DOM para aislar estilos
  - propiedad 'gasto' para asociar un objeto gasto
*/

const tpl = document.getElementById('tpl-mi-gasto');

class MiGasto extends HTMLElement {
  constructor() {
    super();
    this._gasto = null;
    this._root = this.attachShadow({ mode: 'closed' });
    this._root.appendChild(tpl.content.cloneNode(true));
    // pequeña ayuda para seleccionar elementos del shadow DOM
    this.$ = (sel) => this._root.querySelector(sel);
  }

  // Setter para asignar un gasto al componente
  set gasto(g) {
    this._gasto = g;
    this._render();
  }

  get gasto() {
    return this._gasto;
  }

  // Renderiza los datos del gasto dentro del componente
  _render() {
    if (!this._gasto) return;

    const descripcion = this.$('#descripcion');
    const valor = this.$('#valor');
    const fecha = this.$('#fecha');
    const etiquetas = this.$('#etiquetas');
    const valorProm = this.$('#valorProminent');

    descripcion.textContent = this._gasto.descripcion || '(sin descripción)';
    valor.textContent = `${this._gasto.valor} €`;
    valorProm.textContent = `${this._gasto.valor} €`;

    // Fecha en formato legible
    const dt = new Date(this._gasto.fecha);
    fecha.textContent = dt.toLocaleString();

    // Mostrar etiquetas si existen
    etiquetas.textContent = (this._gasto.etiquetas && this._gasto.etiquetas.length > 0)
      ? this._gasto.etiquetas.join(' · ')
      : 'Sin etiquetas';

    // Configurar botones y acciones
    this._setupActions();
  }

  // Configura los botones de editar y borrar
  _setupActions() {
    const btnDelete = this.$('#btnDelete');
    const btnEdit = this.$('#btnEdit');
    const editForm = this.$('#editForm');
    const cancel = this.$('#cancelEdit');
    const submit = this.$('#submitEdit');

    // Rellena los campos del formulario de edición
    const fillEditFields = () => {
      this.$('#editDescripcion').value = this._gasto.descripcion || '';
      this.$('#editValor').value = this._gasto.valor != null ? this._gasto.valor : '';

      // Convertir timestamp en valor válido para <input datetime-local>
      const d = new Date(this._gasto.fecha);
      const pad = n => String(n).padStart(2,'0');
      const yyyy = d.getFullYear();
      const mm = pad(d.getMonth() + 1);
      const dd = pad(d.getDate());
      const hh = pad(d.getHours());
      const mi = pad(d.getMinutes());
      this.$('#editFecha').value = `${yyyy}-${mm}-${dd}T${hh}:${mi}`;

      this.$('#editEtiquetas').value = (this._gasto.etiquetas || []).join(', ');
    };

    // BORRAR gasto
    btnDelete.onclick = () => {
      if (confirm('¿Seguro que quieres borrar este gasto?')) {
        borrarGasto(this._gasto.id);
        // Avisamos al contenedor para que vuelva a pintar la lista
        this.dispatchEvent(new CustomEvent('gasto-borrado', { bubbles:true }));
      }
    };

    // Mostrar/ocultar formulario de edición
    btnEdit.onclick = () => {
      const mostrando = editForm.classList.contains('show');
      if (!mostrando) {
        fillEditFields();
        editForm.classList.add('show');
      } else {
        editForm.classList.remove('show');
      }
    };

    // CANCELAR edición
    cancel.onclick = (ev) => {
      ev.preventDefault();
      editForm.classList.remove('show');
    };

    // CONFIRMAR edición
    submit.onclick = (ev) => {
      ev.preventDefault();

      // Leer valores actualizados
      const newDesc = this.$('#editDescripcion').value.trim();
      const newVal = Number(this.$('#editValor').value);
      const newFechaStr = this.$('#editFecha').value;
      const newEtiquetasRaw = this.$('#editEtiquetas').value;

      // Actualizar datos usando los métodos del propio gasto
      if (typeof this._gasto.actualizarDescripcion === 'function') {
        this._gasto.actualizarDescripcion(newDesc);
      } else {
        this._gasto.descripcion = newDesc;
      }

      if (typeof this._gasto.actualizarValor === 'function') {
        this._gasto.actualizarValor(newVal);
      } else {
        this._gasto.valor = isNaN(newVal) ? 0 : newVal;
      }

      if (typeof this._gasto.actualizarFecha === 'function') {
        this._gasto.actualizarFecha(newFechaStr);
      } else {
        const ts = Date.parse(newFechaStr);
        if (!isNaN(ts)) this._gasto.fecha = ts;
      }

      // Etiquetas → reemplazar completamente la lista
      const tags = newEtiquetasRaw.split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      if (typeof this._gasto.borrarEtiquetas === 'function' &&
          typeof this._gasto.anyadirEtiquetas === 'function') {

        if (this._gasto.etiquetas && this._gasto.etiquetas.length > 0) {
          this._gasto.borrarEtiquetas(...this._gasto.etiquetas);
        }

        if (tags.length > 0) this._gasto.anyadirEtiquetas(...tags);

      } else {
        this._gasto.etiquetas = tags;
      }

      // Volver a renderizar el componente
      this._render();
      this.dispatchEvent(new CustomEvent('gasto-editado', { bubbles:true }));
      this.$('#editForm').classList.remove('show');
    };
  }
}

customElements.define('mi-gasto', MiGasto);


// -----------------------------
// FUNCIONES GENERALES DE UI
// -----------------------------
const contListado = document.getElementById('listadoGastos');
const contTotal = document.getElementById('totalGastos');
const formCrear = document.getElementById('createGastoForm');
const btnReset = document.getElementById('btnReset');

// Muestra el total de gastos
function pintarTotal() {
  const total = calcularTotalGastos();
  contTotal.innerHTML = `<div style="text-align:right"><strong>Total gastos:</strong> ${total} €</div>`;
}

// Renderiza la lista completa de gastos
function renderListado() {
  contListado.innerHTML = '';
  const gastos = listarGastos();

  // Si no hay gastos
  if (!gastos || gastos.length === 0) {
    contListado.innerHTML = `<div style="color:#9ca3af">No hay gastos. Crea uno en el formulario de la derecha.</div>`;
    pintarTotal();
    return;
  }

  // Crear un componente <mi-gasto> por cada gasto
  gastos.forEach(gasto => {
    const el = document.createElement('mi-gasto');
    el.gasto = gasto;

    // Detectar eventos de borrado/edición
    el.addEventListener('gasto-borrado', () => {
      renderListado();
      pintarTotal();
    });
    el.addEventListener('gasto-editado', () => {
      renderListado();
      pintarTotal();
    });

    contListado.appendChild(el);
  });

  pintarTotal();
}

// Manejar creación de nuevos gastos
formCrear.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const fd = new FormData(formCrear);

  const descripcion = (fd.get('descripcion') || '').toString().trim();
  const valor = fd.get('valor');
  const fecha = fd.get('fecha');
  const etiquetasRaw = (fd.get('etiquetas') || '').toString();

  const etiquetas = etiquetasRaw.split(',')
    .map(t => t.trim())
    .filter(t => t.length > 0);

  const gasto = new CrearGasto(descripcion, valor, fecha, ...etiquetas);
  anyadirGasto(gasto);

  formCrear.reset();
  renderListado();
  pintarTotal();
});

// Botón para resetear el formulario
btnReset.addEventListener('click', () => formCrear.reset());

// Inicializa con algunos ejemplos si la lista está vacía
(function initSample() {
  if (listarGastos().length === 0) {
    anyadirGasto(new CrearGasto('Compra A', 23.50, '2021-10-06T15:10:00', 'casa','comida'));
    anyadirGasto(new CrearGasto('Transporte', 2.75, '2021-10-06T09:30:00', 'movilidad'));
    anyadirGasto(new CrearGasto('Café', 1.85, '2021-10-07T10:00:00', 'ocio'));
  }

  renderListado();
  pintarTotal();
})();
