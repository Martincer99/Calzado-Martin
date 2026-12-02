 // Cargar el carrito guardado o iniciar uno vacío
let carrito = JSON.parse(localStorage.getItem('carrito')) || [];

function cerrarSesion() {
  localStorage.removeItem('token');
  localStorage.removeItem('usuarioNombre');
  localStorage.removeItem('usuarioIdLogueado');
  localStorage.removeItem('carrito');
  carrito = [];
  window.location.href = 'Login.html';
}

// 2. Actualizar la cantidad total de pares en el botón del encabezado
function actualizarContador() {
  const contador = document.getElementById('contador-carrito');
  if (contador) {
    const totalPares = carrito.reduce((total, prod) => total + prod.cantidad, 0);
    contador.textContent = totalPares;
  }
}

// Función para agregar productos (Maneja Cantidades, Tallas y la Base de Datos)
function agregarAlCarrito(nombre, precio, idSelectTalla) {
  const usuarioId = localStorage.getItem('usuarioIdLogueado');
  const token = localStorage.getItem('token');

  if (!usuarioId || !token) {
    const irALogin = confirm(
      '👟 Por favor inicia sesión o regístrate primero para agregar zapatos al carrito.\n\n¿Quieres ir a Iniciar Sesión ahora?'
    );
    if (irALogin) {
      window.location.href = 'Login.html';
    }
    return;
  }

  const selectTalla = document.getElementById(idSelectTalla);
  const tallaSeleccionada = selectTalla ? selectTalla.value : '40';

  const productoExistente = carrito.find(
    (prod) => prod.nombre === nombre && prod.talla === tallaSeleccionada
  );

  if (productoExistente) {
    productoExistente.cantidad += 1;
    alert(
      `¡Agregaste otro par de "${nombre}" (Talla: ${tallaSeleccionada})!\nTienes ${productoExistente.cantidad} unidades en total.`
    );
  } else {
    carrito.push({
      nombre: nombre,
      precio: precio,
      cantidad: 1,
      talla: tallaSeleccionada,
    });
    alert(`¡Listo! Se agregó "${nombre}" (Talla: ${tallaSeleccionada}) al carrito.`);
    enviarPedidoAMongo(nombre, tallaSeleccionada, precio);
  }

  localStorage.setItem('carrito', JSON.stringify(carrito));
  actualizarContador();
}

// Función para cargar los pedidos desde MongoDB y mostrarlos en la consola
async function cargarPedidos() {
  const tokenGuardado = localStorage.getItem('token');

  if (!tokenGuardado) {
    console.warn('No hay token en localStorage. Inicia sesión primero.');
    return;
  }

  try {
    const respuesta = await fetch('/api/pedidos', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + tokenGuardado,
      },
    });

    const resultado = await respuesta.json();

    if (respuesta.ok) {
      console.log('Pedidos cargados de MongoDB:', resultado);

      resultado.forEach((pedido) => {
        const datosUsuario = pedido.usuarioId;
        const nombreCompleto = datosUsuario
          ? `${datosUsuario.nombre || ''} ${datosUsuario.apellido || ''}`.trim() ||
            datosUsuario.usuario ||
            'Usuario sin nombre'
          : 'Usuario no encontrado';
        console.log(
          `Comprador: ${nombreCompleto} | Zapato: ${pedido.zapato} | Talla: ${pedido.talla} | Precio: $${pedido.precio}`
        );
      });
    } else {
      console.error(
        'No se pudo cargar el pedido:',
        resultado.error || resultado.mensaje || respuesta.status
      );
    }
  } catch (error) {
    console.error('Error al cargar pedidos:', error);
  }
}

// Función para guardar un pedido en la base de datos MongoDB
async function enviarPedidoAMongo(zapato, talla, precio) {
  const token = localStorage.getItem('token');
  const usuarioId = localStorage.getItem('usuarioIdLogueado');

  if (!token || !usuarioId) {
    console.warn('Falta token o usuarioId en localStorage. Inicia sesión primero.');
    return;
  }

  try {
    const res = await fetch('/api/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token,
      },
      body: JSON.stringify({
        usuarioId: usuarioId,
        zapato: zapato,
        talla: String(talla),
        precio: Number(precio),
      }),
    });

    const data = await res.json();
    if (res.ok) {
      console.log('Guardado en MongoDB:', data);
    } else {
      console.error('Error al guardar en MongoDB:', data.error || data.mensaje || res.status);
    }
  } catch (err) {
    console.error('Error de red al guardar pedido:', err);
  }
}

// 4. Ver los detalles acumulados del carrito
function verCarrito() {
  if (carrito.length === 0) {
    alert('El carrito está vacío.');
    return;
  }

  let resumen = 'TU CARRITO EN CALZADO MARTIN:\n\n';
  let totalPagar = 0;

  carrito.forEach((prod, index) => {
    const subtotal = prod.precio * prod.cantidad;
    totalPagar += subtotal;
    resumen += `${index + 1}. ${prod.nombre} (x${prod.cantidad}) = $${subtotal.toLocaleString()} COP\n`;
  });

  resumen += `\n-----------------------------------`;
  resumen += `\nTOTAL A PAGAR: $${totalPagar.toLocaleString()} COP`;

  alert(resumen);
}

// 5. Función para vaciar completamente el carrito
function vaciarCarrito() {
  if (carrito.length === 0) {
    alert('El carrito ya está vacío.');
    return;
  }

  const confirmar = confirm('¿Estás seguro de que deseas vaciar todo el carrito?');
  if (confirmar) {
    carrito = [];
    localStorage.removeItem('carrito');
    actualizarContador();
    alert('El carrito se ha limpiado correctamente.');
  }
}

// Función para abrir y cerrar el menú lateral al hacer clic en ☰ o en ✕
function toggleMenu() {
  const menu = document.getElementById('menu-lateral');
  const overlay = document.getElementById('overlay');
  if (menu && overlay) {
    menu.classList.toggle('activo');
    overlay.classList.toggle('activo');
  }
}

function verPerfil() {
  toggleMenu();
  alert('PERFIL DE USUARIO\n\nNombre: Cliente Registrado\nRol: Comprador\nEstado: Activo');
}

function verSobreNosotros() {
  toggleMenu();
  alert(
    'SOBRE NOSOTROS\n\nEn Calzado Martín nos especializamos en ofrecer el mejor calzado Deportivo y Casual con excelente calidad y confort.'
  );
}

function verAcercadelaEmpresa() {
  toggleMenu();
  alert(
    'CALZADO MARTÍN S.A.S.\n\nEmpresa colombiana dedicada a la comercialización de calzado de alta resistencia.\nBogotá, Colombia.'
  );
}

document.addEventListener('DOMContentLoaded', () => {
  actualizarContador();

  const zonaUsuario = document.getElementById('zona-usuario');
  const token = localStorage.getItem('token');
  const nombre = localStorage.getItem('usuarioNombre');

  if (zonaUsuario && token) {
    zonaUsuario.innerHTML = `<span class="saludo-usuario">👋 Hola, ${nombre || 'Cliente'}</span>`;
  }

  const btnCerrar = document.getElementById('btn-cerrar-sesion');
  if (btnCerrar) {
    btnCerrar.addEventListener('click', (event) => {
      event.preventDefault();
      cerrarSesion();
    });
  }
});