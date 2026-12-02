async function solicitarCodigo() {
  const correo = document.getElementById('correo-recuperar').value.trim();

  if (!correo) {
    alert('Por favor ingresa tu correo electrónico.');
    return;
  }

  try {
    const res = await fetch('/api/recuperar/solicitar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: correo })
    });

    const data = await res.json();
    if (res.ok) {
      alert(data.mensaje || '✅ Código enviado exitosamente al correo.');
      document.getElementById('paso-restablecer').style.display = 'block';
      return;
    } 

    // Si el correo no está registrado, mostramos el mensaje del servidor
    if (res.status === 404 || data.noRegistrado) {
        alert(data.mensaje || 'Ese correo no está registrado en Calzado Martín. Regístralo primero.');
        window.location.href = 'Registro.html';
        return;
    }
      alert(data.mensaje || 'No se pudo procesar la solicitud.');
    } catch (error) {
    console.error('Error al solicitar código:', error);
    alert('Error de conexión con el servidor.');
  }
}

async function restablecerPassword() {
  const correo = document.getElementById('correo-recuperar').value.trim();
  const codigo = document.getElementById('codigo-recuperar').value.trim();
  const nuevaPassword = document.getElementById('nueva-password').value;
  const confirmarPassword = document.getElementById('confirmar-password').value;

  if (!correo || !codigo || !nuevaPassword || !confirmarPassword) {
    alert('Completa todos los campos.');
    return;
  }

  if (nuevaPassword.length < 6 || nuevaPassword.length > 10) {
    alert('La contraseña debe tener entre 6 y 10 caracteres.');
    return;
  }

  if (nuevaPassword !== confirmarPassword) {
    alert('Las contraseñas no coinciden.');
    return;
  }

  try {
    const res = await fetch('/api/recuperar/restablecer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usuario: correo,
        codigo: codigo,
        nuevaPassword: nuevaPassword
      })
    });

    const data = await res.json();
    if (res.ok) {
      alert('✅ Contraseña actualizada con éxito. Ahora inicia sesión.');
      window.location.href = 'Login.html';
    } else {
      alert(data.mensaje || 'No se pudo actualizar la contraseña.');
    }
  } catch (error) {
    console.error('Error al restablecer contraseña:', error);
    alert('Error de conexión con el servidor.');
  }
}