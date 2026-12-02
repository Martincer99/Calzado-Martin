async function validarYGuardar() {
    const nombre = document.getElementById('nombre').value.trim();
    const apellido = document.getElementById('apellido').value.trim();
    const cedula = document.getElementById('cedula').value.trim();
    const usuario = document.getElementById('usuario').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm_password').value;
    const fecha = document.getElementById('fecha_nacimiento').value;

    // Verificar campos vacíos
    if (!nombre || !apellido || !cedula || !usuario || !password || !confirmPassword || !fecha) {
      alert("Por favor completa todos los campos.");
      return;
    }

    //validar que el nombre y apellido solo contengan letras//
    const regexSoloLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    
    if (!regexSoloLetras.test(nombre)) {
      alert("El nombre solo debe contener letras.");
      return;
    }

    if (!regexSoloLetras.test(apellido)) {
      alert("El apellido solo debe contener letras.");
      return;
    }
    // Validar cédula
    if (cedula.length < 7 || cedula.length > 10) {
      alert("La cédula debe tener entre 7 y 10 dígitos.");
      return;
    }

//validar correo electrónico
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexCorreo.test(usuario)) {
      alert("Ingresa un correo electrónico válido.");
      return;
    }

    // Validar contraseñas
    const regexPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,10}$/;
    if (!regexPassword.test(password)) {
      alert("La contraseña debe tener entre 6 y 10 caracteres, incluyendo al menos una letra mayúscula, una letra minúscula, un número y un carácter especial.");
      return;
    }

    //Petición al Backend para guardar los datos del usuario en MongoDB
    try {
      console.log('Enviando datos de registro al servidor...');
        const response = await fetch('/api/registro', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ nombre, apellido, cedula, usuario, password, fecha })
        });
        const resultado = await response.json();
        console.log('Respuestas recibidas', resultado);

        if (!response.ok) {
    if (resultado.tipoError === 'USUARIO_REGISTRADO') {
        alert(resultado.error ||"Usuario ya se encuentra registrado. Inicia sesion");
        window.location.href = 'Login.html';
        return;
      } else {
            alert(resultado.error ||"Hubo un error al guardar tus datos. Por favor intenta nuevamente.");
            return;
        }
    }

    alert(`¡Registro Exitoso!\nBienvenido(a): ${nombre} ${apellido}. Ya puedes iniciar sesión.`);
    window.location.href = 'Login.html';
        

    } catch (error) {
        console.error('Error enviando datos:', error);
        alert("Hubo un error al guardar tus datos. Por favor intenta nuevamente.");
    }
  }