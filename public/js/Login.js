async function validarInicioSesion(event) {
    // Detiene la recarga automática de la página
    if (event) event.preventDefault();

    const usuarioIngresado = document.getElementById('usuario-login').value.trim();
    const passwordIngresada = document.getElementById('password-login').value;

    //Validar campos vacíos
    if (!usuarioIngresado || !passwordIngresada) {
      alert("Por favor ingresa tu correo y contraseña.");
      return;
    }

    //Validar estructura de correo válido
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexCorreo.test(usuarioIngresado)) {
      alert("Por favor ingresa un correo electrónico válido.");
      return;
    }

    //Consultar al servidor y MongoDB
    try {
      const respuesta = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuario: usuarioIngresado,
          password: passwordIngresada
        })
      });

      const resultado = await respuesta.json();

      //Si Todo coincide Entra al Catálogo
      if (respuesta.ok) {
        const nombreCompleto =
         `${resultado.nombre || ''} ${resultado.apellido || ''}`.trim() ||
          resultado.usuario?.nombre ||
           resultado.nombre ||
           'Usuario';
        localStorage.setItem("usuarioIdLogueado", resultado.id);
        localStorage.setItem("token", resultado.token);
        localStorage.setItem("usuarioNombre", nombreCompleto);
        alert(`¡Inicio de sesión exitoso!\nBienvenido(a): ${nombreCompleto}.`);
        window.location.href = 'Catalogo.html';
        return;
      }

      //Si el correo no existe en MongoDB Ve a Registro
      if (resultado.tipoError === 'NO_REGISTRADO') {
        alert("Usuario no registrado. Registrate");
        window.location.href = 'Registro.html';
        return;
      }

      //Si el correo sí existe, pero la clave está mal Ve a Error
      if (resultado.tipoError === 'CLAVE_INCORRECTA') {
        window.location.href = 'Error.html';
        return;
      }

    } catch (error) {
      console.error('Error al conectar:', error);
      alert('Ocurrió un error al conectar con el servidor.');
    }
  } 