require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const dbURI = process.env.MONGO_URI;
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

//Configurar Express para las imagenes, estilos y archivos HTML del proyecto
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cargar las variables de entorno al inicio absoluto
require('dotenv').config();

// Conectar a la base de datos MongoDB
mongoose.connect(dbURI)
    .then(() => console.log('Conectado exitosamente a MongoDB'))
    .catch(err => console.error('Error al conectar a MongoDB:', err));
    
    // Definir el esquema y modelo de usuario
const usuarioSchema = new mongoose.Schema({
    nombre: String,
    apellido: String,
    cedula: String,
    usuario: { type: String, unique: true },
    password: String,
    fecha_nacimiento: Date
});

const Usuario = mongoose.model('Usuario', usuarioSchema);

// Definir el esquema para los Pedidos (Relación / Llave Foránea)
const pedidoSchema = new mongoose.Schema({
  usuarioId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Usuario', 
    required: true 
  },
  zapato: { type: String, required: true },
  talla: { type: String, required: true },
  precio: { type: Number, required: true },
  fecha: { type: Date, default: Date.now }
});

const Pedido = mongoose.model('Pedido', pedidoSchema);

// Middleware para verificar que el usuario tenga un token válido (Guardia de Seguridad)
function verificarToken(req, res, next) {
  // Capturar el token desde los encabezados (Headers) de la petición
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  //console.log("Token recibido:", authHeader);

  if (!authHeader) {
    return res.status(403).json({ error: 'Acceso denegado. No se proporcionó un token de seguridad.' });
  }

  
    // Si viene con el formato "Bearer <token>", extraemos solo el hash
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7, authHeader.length) : authHeader;
    
    // Verificar que la firma coincida con nuestra clave secreta del .env
    jwt.verify(token, process.env.JWT_SECRET, (err, verificado) => {
      if (err) {
        return res.status(403).json({ error: 'Token inválido o expirado.' });
      }
    req.user = verificado;
    next();
  });
}

// Ruta para guardar un pedido vinculado al usuario (Llave Foránea)
app.post('/api/pedidos', verificarToken, async (req, res) => {
  try {
    const { usuarioId, zapato, talla, precio } = req.body;
 
    const nuevoPedido = new Pedido({
      usuarioId,
      zapato,
      talla,
      precio
    });

    await nuevoPedido.save();
    return res.status(201).json({ mensaje: '¡Pedido guardado exitosamente en el carrito!' });

  } catch (error) {
    console.error("Error al guardar el pedido:", error);
    return res.status(500).json({ error: 'Error al procesar el pedido.' });
  }
});

// Ruta para consultar los pedidos y ver qué usuario los hizo (Usando Populate)
app.get('/api/pedidos', verificarToken, async (_req, res) => {
    try {
      const listaPedidos = await Pedido.find().populate('usuarioId', 'nombre apellido usuario');
      return res.status(200).json(listaPedidos);
    } catch (error) {
      console.log("Error exacto en el servidor:", error);
      return res.status(500).json({ error: 'Error al consultar los pedidos.' });
    }
  });

// Ruta para manejar el registro de usuarios
app.post('/api/registro', async (req, res) => {
    try {
        const { nombre, apellido, cedula, usuario, password, fecha_nacimiento } = req.body;
        // Validar si el usuario ya existe en la base de datos
        const usuarioExistente = await Usuario.findOne({ usuario: usuario });
        if (usuarioExistente) {
            return res.status(400).json({ tipoError: 'USUARIO_REGISTRADO', error: 'El usuario ya se encuentra registrado. Inicia sesión.' });
        }
        // Si el usuario no existe, encriptar la contraseña y guardar el nuevo usuario
        const saltRounds = 10;
        const passwordEncriptada = await bcrypt.hash(password, saltRounds);
        const nuevoUsuario = new Usuario({ nombre, apellido, cedula, usuario, password: passwordEncriptada, fechaNacimiento: fecha_nacimiento });
        await nuevoUsuario.save();
        res.status(201).json({ message: 'Usuario registrado exitosamente en MongoDB' });
    } catch (error) {
        res.status(500).json({ message: 'Error al registrar usuario en MongoDB' });
    }
});

//Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor de Calzado Martin listo en http://localhost:${PORT}`);
});
app.get('/', (req, res) => res.redirect('/Catalogo.html'));

// Ruta para verificar inicio de sesión en MongoDB de forma segura
app.post('/api/login', async (req, res) => {
  try {
    const { usuario, password } = req.body;

    // Buscar si el correo existe en MongoDB
    const usuarioExiste = await Usuario.findOne({ usuario: usuario });

    if (!usuarioExiste) {
      return res.status(404).json({ 
        tipoError: 'NO_REGISTRADO', 
        mensaje: 'El correo no está registrado.' 
      });
    }

    // Comparar la contraseña ingresada con el hash encriptado
    const passwordCorrecta = await bcrypt.compare(password, usuarioExiste.password);

    if (!passwordCorrecta) {
      return res.status(401).json({ 
        tipoError: 'CLAVE_INCORRECTA', 
        mensaje: 'La contraseña es incorrecta.' 
      });
    }

    // Si todo es correcto
  const token = jwt.sign(
    { id: usuarioExiste._id, usuario: usuarioExiste.usuario },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
    return res.status(200).json({ 
      mensaje: 'Inicio de sesión exitoso', 
      nombre: usuarioExiste.nombre,
      apellido: usuarioExiste.apellido,
      id: usuarioExiste._id,
      token: token
    });

  } catch (error) {
    console.error("Error en servidor:", error);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
});

// Almacén temporal en memoria
const codigosRecuperacion = new Map();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Solicitar código de recuperación al correo
app.post('/api/recuperar/solicitar', async (req, res) => {
  try {
    const { usuario } = req.body;
    const correoLimpio = (usuario || '').trim().toLowerCase();

    const usuarioExiste = await Usuario.findOne({ usuario: correoLimpio });

    // Respondemos igual aunque no exista para no revelar correos registrados
    if (!usuarioExiste) {
      return res.status(404).json({
        noRegistrado: true,
        mensaje: 'Ese correo no está registrado en Calzado Martín. Regístralo primero.'
      });
    }

    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    const expira = Date.now() + 15 * 60 * 1000; // 15 minutos
    codigosRecuperacion.set(correoLimpio, { codigo, expira });

    console.log(`🔑 Código de recuperación para ${correoLimpio}: ${codigo}`);

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail({
        from: `"Calzado Martín" <${process.env.EMAIL_USER}>`,
        to: correoLimpio,
        subject: 'Recuperación de contraseña - Calzado Martín',
        text: `Hola ${usuarioExiste.nombre || ''},\n\nTu código para restablecer tu contraseña es: ${codigo}\nEste código vence en 15 minutos.`
      });
    }

    return res.status(200).json({
      mensaje: '✅ Código enviado exitosamente al correo.'
    });
  } catch (error) {
    console.error('Error en /api/recuperar/solicitar:', error);
    return res.status(500).json({ mensaje: 'Error interno al enviar el código.' });
  }
});

// Verificar código y guardar la nueva contraseña
app.post('/api/recuperar/restablecer', async (req, res) => {
  try {
    const { usuario, codigo, nuevaPassword } = req.body;
    const correoLimpio = (usuario || '').trim().toLowerCase();

    if (!nuevaPassword || nuevaPassword.length < 6 || nuevaPassword.length > 10) {
      return res.status(400).json({
        mensaje: 'La contraseña debe tener entre 6 y 10 caracteres.'
      });
    }

    const registroCodigo = codigosRecuperacion.get(correoLimpio);
    if (!registroCodigo || registroCodigo.codigo !== String(codigo).trim()) {
      return res.status(400).json({ mensaje: 'El código ingresado no es válido.' });
    }

    if (Date.now() > registroCodigo.expira) {
      codigosRecuperacion.delete(correoLimpio);
      return res.status(400).json({ mensaje: 'El código ha expirado. Solicita uno nuevo.' });
    }

    const usuarioExiste = await Usuario.findOne({ usuario: correoLimpio });
    if (!usuarioExiste) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    }

    const hashPassword = await bcrypt.hash(nuevaPassword, 10);
    usuarioExiste.password = hashPassword;
    await usuarioExiste.save();

    codigosRecuperacion.delete(correoLimpio);

    return res.status(200).json({ mensaje: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    console.error('Error en /api/recuperar/restablecer:', error);
    return res.status(500).json({ mensaje: 'Error interno al restablecer la contraseña.' });
  }
});