const VERSION_APP = "1.0.0";

localStorage.setItem("versionApp", VERSION_APP);
/* =====================================================
   VARIABLES GLOBALES
===================================================== */
let sacerdotes = [];
let sacerdoteEliminar = null;

/* =====================================================
   ELEMENTOS DEL DOM
===================================================== */
const form = document.getElementById("formSacerdote");
const tablaBody = document.getElementById("tablaBody");
const buscador = document.getElementById("buscador");
const tituloFormulario = document.getElementById("tituloFormulario");
const sacerdoteId = document.getElementById("sacerdoteId");
const nombre = document.getElementById("nombre");
const fechaNacimiento = document.getElementById("fechaNacimiento");
const fechaOrdenacion = document.getElementById("fechaOrdenacion");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const modalEliminar = document.getElementById("modalEliminar");
const nombreEliminar = document.getElementById("nombreEliminar");
const btnCerrarModal = document.getElementById("btnCerrarModal");
const btnConfirmarEliminar = document.getElementById("btnConfirmarEliminar");
const btnExportar = document.getElementById("btnExportar");
const btnImportar = document.getElementById("btnImportar");
const archivoImportacion = document.getElementById("archivoImportacion");

/* =====================================================
   INICIO
===================================================== */
document.addEventListener("DOMContentLoaded", iniciarAplicacion);

/* =====================================================
   FUNCIÓN PRINCIPAL
===================================================== */
function iniciarAplicacion() {
    cargarSacerdotes();
    configurarEventos();
}

/* =====================================================
   EVENTOS
===================================================== */
function configurarEventos() {
    form.addEventListener("submit", guardarSacerdote);
    btnExportar.addEventListener("click", exportarRegistros);
    btnImportar.addEventListener("click", () => archivoImportacion.click());
    archivoImportacion.addEventListener("change", importarRegistros);
    buscador.addEventListener("input", filtrarSacerdotes);
    btnCancelar.addEventListener("click", cancelarEdicion);
    btnCerrarModal.addEventListener("click", cerrarModalEliminar);
    btnConfirmarEliminar.addEventListener("click", eliminarSacerdote);
}

/* =====================================================
   GUARDAR LOCAL
===================================================== */
function guardarLocal() {
    try {
        localStorage.setItem("sacerdotes", JSON.stringify(sacerdotes));
    } catch (error) {
        console.error(error);
        mostrarToast("Error guardando datos", "error");
    }
}

/* =====================================================
   OBTENER DATOS
===================================================== */
function cargarSacerdotes() {
    try {
        const datos = localStorage.getItem("sacerdotes");

        sacerdotes = datos ? JSON.parse(datos) : [];

        renderizarTabla();
        renderizarEventosSemana();
        renderizarProximosEventos();
    } catch (error) {
        console.error(error);
        mostrarToast("Error al cargar registros", "error");
        sacerdotes = [];
    }
}

/* =====================================================
   GUARDAR O ACTUALIZAR
===================================================== */
function guardarSacerdote(evento) {
    evento.preventDefault();

    if (!validarFormulario()) return;

    try {
        const datos = {
            id: sacerdoteId.value ? Number(sacerdoteId.value) : Date.now(),
            nombre: nombre.value.trim(),
            fecha_nacimiento: fechaNacimiento.value,
            fecha_ordenacion: fechaOrdenacion.value
        };

        if (sacerdoteId.value) {
            const indice = sacerdotes.findIndex(s => s.id == sacerdoteId.value);

            if (indice === -1) {
                mostrarToast("Registro no encontrado", "error");
            }

            sacerdotes[indice] = datos;

            mostrarToast("Registro actualizado", "success");
        } else {
            sacerdotes.push(datos);

            mostrarToast("Registro guardado", "success");
        }

        guardarLocal();
        limpiarFormulario();
        cargarSacerdotes();
    } catch (error) {
        console.error(error);
        mostrarToast("Error guardando registro", "error");
    }
}

/* =====================================================
   EDITAR
===================================================== */
function editarSacerdote(id) {
    const sacerdote = sacerdotes.find(s => s.id === id);

    if (!sacerdote) return;

    sacerdoteId.value = sacerdote.id;
    nombre.value = sacerdote.nombre;
    fechaNacimiento.value = sacerdote.fecha_nacimiento;
    fechaOrdenacion.value = sacerdote.fecha_ordenacion;
    tituloFormulario.textContent = "Editar Registro";
    btnGuardar.textContent = "Actualizar";
    btnCancelar.classList.remove("oculto");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =====================================================
   CANCELAR EDICIÓN
===================================================== */
function cancelarEdicion() {
    limpiarFormulario();
}

/* =====================================================
   LIMPIAR FORMULARIO
===================================================== */
function limpiarFormulario() {
    form.reset();
    sacerdoteId.value = "";
    tituloFormulario.textContent = "Nuevo Registro";
    btnGuardar.textContent = "Guardar";
    btnCancelar.classList.add("oculto");
}

/* =====================================================
   ELIMINAR
===================================================== */
function abrirModalEliminar(id) {
    sacerdoteEliminar = id;

    const sacerdote = sacerdotes.find(s => s.id === id);

    nombreEliminar.textContent = sacerdote.nombre;
    modalEliminar.classList.add("modal-activo");
}

function cerrarModalEliminar() {
    sacerdoteEliminar = null;
    modalEliminar.classList.remove("modal-activo");
}

function eliminarSacerdote() {
    try {
        sacerdotes = sacerdotes.filter(s => s.id !== sacerdoteEliminar);
        
        guardarLocal();
        cerrarModalEliminar();
        cargarSacerdotes();
        mostrarToast("Registro eliminado", "success");
    } catch (error) {
        console.error(error);
        mostrarToast("Error eliminado registro", "error");
    }
}

/* =====================================================
   TABLA
===================================================== */
function renderizarTabla() {
    const texto = buscador.value.toLowerCase();
    const datos = sacerdotes
        .filter(s => s.nombre.toLowerCase().includes(texto))
        .sort(ordenarPorProximoEvento);

    if (datos.length === 0) {
        tablaBody.innerHTML = `
            <tr>
                <td colspan="7" class="sin-registros">Sin registros</td>
            </tr>
        `;

        return;
    }

    tablaBody.innerHTML = "";

    datos.forEach(sacerdote => {
        const edad = calcularEdad(sacerdote.fecha_nacimiento);
        const aniosSacerdocio = calcularEdad(sacerdote.fecha_ordenacion);
        const evento = obtenerProximoEvento(sacerdote);
        const fila = document.createElement("tr");

        if (evento.dias <= 7) {
            fila.classList.add("proximo-evento");
        }

        fila.innerHTML = `
            <td>${sacerdote.nombre}</td>
            <td>${formatearFecha(sacerdote.fecha_nacimiento)}</td>
            <td>${edad}</td>
            <td>${formatearFecha(sacerdote.fecha_ordenacion)}</td>
            <td>${aniosSacerdocio}</td>
            <td>${evento.tipo}</td>
            <td>${evento.fecha.toLocaleDateString("es-CL")}</td>
            <td>
                <div class="acciones">
                    <button class="btn btn-editar" onclick="editarSacerdote(${sacerdote.id})">✏️</button>
                    <button class="btn btn-eliminar" onclick="abrirModalEliminar(${sacerdote.id})">🗑️</button>
                </div>
            </td>
        `;

        tablaBody.appendChild(fila);
    });
}

/* =====================================================
   BUSCADOR
===================================================== */
function filtrarSacerdotes() {
    renderizarTabla();
}

/* =====================================================
   CALCULAR EDAD O AÑOS DE SACERDOCIO
===================================================== */
function calcularEdad(fecha) {
    const hoy = new Date();
    const partes = fecha.split("-");
    const fechaBase = new Date(
        Number(partes[0]),
        Number(partes[1]) - 1,
        Number(partes[2])
    );
    let edad = hoy.getFullYear() - fechaBase.getFullYear();
    const mes = hoy.getMonth() - fechaBase.getMonth();

    if (mes < 0 || (mes === 0 && hoy.getDate() < fechaBase.getDate())) {
        edad--;
    }

    return edad;
}

/* =====================================================
   FORMATEAR FECHA
===================================================== */
function formatearFecha(fecha) {
    const partes = fecha.split("-");

    return `${partes[2]}-${partes[1]}-${partes[0]}`;
}

/* =====================================================
   OBTENER FECHA DEL PRÓXIMO EVENTO
===================================================== */
function obtenerProximaFecha(fechaOriginal) {
    const hoy = new Date();
    const partes = fechaOriginal.split("-");
    const mes = Number(partes[1]) - 1;
    const dia = Number(partes[2]);
    let fechaEvento = new Date(hoy.getFullYear(), mes, dia);

    fechaEvento.setHours(0, 0, 0, 0);

    const hoyLimpio = new Date();

    hoyLimpio.setHours(0, 0, 0, 0);

    if (fechaEvento < hoyLimpio) {
        fechaEvento = new Date(hoy.getFullYear() + 1, mes, dia);
    }

    return fechaEvento;
}

/* =====================================================
   DIFERENCIA DE DÍAS
===================================================== */
function diasHasta(fechaEvento) {
    const hoy = new Date();

    hoy.setHours(0, 0, 0, 0);

    const diferencia = fechaEvento - hoy;

    return Math.floor(diferencia / (1000 * 60 * 60 * 24));
}

/* =====================================================
   OBTENER PRÓXIMO EVENTO
===================================================== */
function obtenerProximoEvento(sacerdote) {
    const cumple = obtenerProximaFecha(sacerdote.fecha_nacimiento);
    const aniversario = obtenerProximaFecha(sacerdote.fecha_ordenacion);
    const diasCumple = diasHasta(cumple);
    const diasAniversario = diasHasta(aniversario);

    if (diasCumple <= diasAniversario) {
        return {
            tipo: "Cumpleaños",
            fecha: cumple,
            dias: diasCumple
        };
    }

    return {
        tipo: "Aniversario",
        fecha: aniversario,
        dias: diasAniversario
    };
}

/* =====================================================
   ORDENAR TABLA
===================================================== */
function ordenarPorProximoEvento(a, b) {
    const eventoA = obtenerProximoEvento(a);
    const eventoB = obtenerProximoEvento(b);

    return eventoA.dias - eventoB.dias;
}

/* =====================================================
   EVENTOS DE LA SEMANA
===================================================== */
function renderizarEventosSemana() {
    renderizarCumpleanosSemana();
    renderizarAniversariosSemana();
}

/* =====================================================
   CUMPLEAÑOS DE LA SEMANA
===================================================== */
function renderizarCumpleanosSemana() {
    const contenedor = document.getElementById("cumpleSemana");

    contenedor.innerHTML = "";

    const lista = sacerdotes.filter(sacerdote => {
        const fecha = obtenerProximaFecha(sacerdote.fecha_nacimiento);

        return diasHasta(fecha) <= 7;
    });

    if (lista.length === 0) {
        contenedor.innerHTML = "<p class='sin-datos'>Sin cumpleaños esta semana.</p>";

        return;
    }

    lista.sort((a, b) => {
        const fechaA = obtenerProximaFecha(a.fecha_nacimiento);
        const fechaB = obtenerProximaFecha(b.fecha_nacimiento);

        return fechaA - fechaB;
    });

    lista.forEach(sacerdote => {
        const edad = calcularEdad(sacerdote.fecha_nacimiento) + 1;

        contenedor.innerHTML += `
            <div class="evento-item">
                <div class="evento-texto">
                    ${sacerdote.nombre}
                    (${edad} años)
                </div>
            </div>
        `;
    });
}

/* =====================================================
   ANIVERSARIOS DE LA SEMANA
===================================================== */
function renderizarAniversariosSemana() {
    const contenedor = document.getElementById("aniversariosSemana");

    contenedor.innerHTML = "";

    const lista = sacerdotes.filter(sacerdote => {
        const fecha = obtenerProximaFecha(sacerdote.fecha_ordenacion);

        return diasHasta(fecha) <= 7;
    });

    if (lista.length === 0) {
        contenedor.innerHTML = "<p class='sin-datos'>Sin aniversarios esta semana.</p>";

        return;
    }

    lista.sort((a, b) => {
        const fechaA = obtenerProximaFecha(a.fecha_nacimiento);
        const fechaB = obtenerProximaFecha(b.fecha_nacimiento);

        return fechaA - fechaB;
    });

    lista.forEach(sacerdote => {
        const anios = calcularEdad(sacerdote.fecha_ordenacion) + 1;

        contenedor.innerHTML += `
            <div class="evento-item">
                <div class="evento-texto">
                    ${sacerdote.nombre}
                    (${anios} años)
                </div>
            </div>
        `;
    });
}

/* =====================================================
   PRÓXIMOS EVENTOS
===================================================== */
function renderizarProximosEventos() {
    const contenedor = document.getElementById("proximosEventos");

    contenedor.innerHTML = "";

    let eventos = [];

    sacerdotes.forEach(sacerdote => {
        eventos.push({
            nombre: sacerdote.nombre,
            tipo: "🎂 Cumpleaños",
            fecha: obtenerProximaFecha(sacerdote.fecha_nacimiento)
        });

        eventos.push({
            nombre: sacerdote.nombre,
            tipo: "✝️ Aniversario",
            fecha: obtenerProximaFecha(sacerdote.fecha_ordenacion)
        });
    });

    eventos.sort((a, b) => a.fecha - b.fecha);

    eventos.slice(0, 5)
        .forEach(evento => {
            const fechaTexto = evento.fecha.toLocaleDateString("es-CL");

            contenedor.innerHTML += `
                <div class="evento-item">
                    <div class="evento-fecha">
                        ${fechaTexto}
                    </div>
                    <div class="evento-texto">
                        ${evento.tipo}
                        <br>
                        ${evento.nombre}
                    </div>
                </div>
            `;
        });
}

/* =====================================================
   VALIDAR FORMULARIO
===================================================== */
function validarFormulario() {
    if (nombre.value.trim() === "" || fechaNacimiento.value === "" || fechaOrdenacion.value === "") {
        mostrarToast("Complete todos los campos", "warning");

        return false;
    }

    return true;
}

/* =====================================================
   EXPORTAR
===================================================== */
function exportarRegistros() {
    try {
        const datos = JSON.stringify(sacerdotes, null, 4);
        const blob = new Blob([datos], {type: "application/json"});
        const enlace = document.createElement("a");
    
        enlace.href = URL.createObjectURL(blob);
        enlace.download = `sacerdotes_${new Date().toISOString().split("T")[0]}.json`;
        enlace.click();
        URL.revokeObjectURL(enlace.href);
    
        mostrarToast("Respaldo exportado", "success");
    } catch (error) {
        console.error(error);
        mostrarToast("Error exportando", "error");
    }
}

/* =====================================================
   IMPORTAR
===================================================== */
async function importarRegistros(evento) {
    try {
        const archivo = evento.target.files[0];
    
        if (!archivo) {
            mostrarToast("No se seleccionó archivo", "warning");
            return;
        };

        if (!archivo.name.toLowerCase().endsWith(".json")) {
            mostrarToast("Debe seleccionar un archivo JSON", "warning");
            return;
        }
    
        const texto = await archivo.text();
        let datos;

        try {
            datos = JSON.parse(texto);
        } catch {
            mostrarToast("El archivo no contiene un JSON válido", "error");
            return;
        }

        if (!Array.isArray(datos)) {
            mostrarToast("Formato JSON incorrecto", "error");
            return;
        }

        const valido = datos.every(item =>
            item.nombre &&
            fechaValida(item.fecha_nacimiento) &&
            fechaValida(item.fecha_ordenacion)
        );

        if (!valido) {
            mostrarToast("Existen registros incompletos", "error");
            return;
        }

        const ids = new Set();
        const duplicados = datos.some(item => {
            if (ids.has(item.id)) return true;
            ids.add(item.id);

            return false;
        });

        if (duplicados) {
            mostrarToast("El archivo contiene IDs duplicados", "error");
            return;
        }

        const confirmar = confirm("La importación reemplazará todos los registros actuales. ¿Desea continuar?");

        if (!confirmar) return;

        sacerdotes = datos;
    
        guardarLocal();
        cargarSacerdotes();
        mostrarToast("Registros importados correctamente", "success");
    } catch (error) {
        console.error(error);
        mostrarToast("Error durante la importación", "error");
    }

    finally {
        evento.target.value = "";
    }
}

/* =====================================================
   VALIDAR FECHA
===================================================== */
function fechaValida(fecha) {
    const patron = /^\d{4}-\d{2}-\d{2}$/;

    if (!patron.test(fecha)) return false;

    const partes = fecha.split("-");
    const fechaObj = new Date(partes[0], partes[1] - 1, partes[2]);

    return !isNaN(fechaObj.getTime());
}

/* =====================================================
   TOAST
===================================================== */
const iconos = {
    success: "✅",
    warning: "⚠️",
    error: "❌"
};

function mostrarToast(mensaje, tipo = "success") {
    const contenedor = document.getElementById("toastContainer");
    const toast = document.createElement("div");

    toast.classList.add("toast");

    switch (tipo) {
        case "success":
            toast.classList.add("toast-success");
            break;
        
        case "warning":
            toast.classList.add("toast-warning");
            break;

        case "error":
            toast.classList.add("toast-error");
            break;
    
        default:
            break;
    }

    toast.textContent = `${iconos[tipo]} ${mensaje}`;
    contenedor.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

if ("servicecWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./service-worker.js")
            .then(() => { console.log("Service Worker registrado"); });
    });
}