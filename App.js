require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const dbURI = process.env.MONGO_URI;
const jwt = require('jsonwebtoken');

//Configurar Express para las imagenes, estilos y archivos HTML del proyecto
app.use(express.static(path.join(__dirname)));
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
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ error: 'Acceso denegado. No se proporcionó un token de seguridad.' });
  }

  try {
    // Si viene con el formato "Bearer <token>", extraemos solo el hash
    const bearerToken = token.startsWith('Bearer ') ? token.slice(7) : token;
    
    // Verificar que la firma coincida con nuestra clave secreta del .env
    const verificado = jwt.verify(bearerToken, process.env.JWT_SECRET);
    req.usuario = verificado;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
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
app.get('/api/pedidos', verificarToken, async (req, res) => {
  try {
    const listaPedidos = await Pedido.find().populate('usuarioId', 'nombre apellido usuario');
    return res.status(200).json(listaPedidos);
  } catch (error) {
    console.error("Error al obtener los pedidos:", error);
    return res.status(500).json({ error: 'Error al consultar los pedidos.' });
  }
});

// Ruta para mostrar los archivos HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Registro.html'));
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

// Ruta para verificar inicio de sesión en MongoDB de forma segura
app.post('/api/login', async (req, res) => {
  try {
    const { usuario, password } = req.body;

    // 1. Buscar si el correo existe en MongoDB
    const usuarioExiste = await Usuario.findOne({ usuario: usuario });

    if (!usuarioExiste) {
      return res.status(404).json({ 
        tipoError: 'NO_REGISTRADO', 
        mensaje: 'El correo no está registrado.' 
      });
    }

    // 2. Comparar la contraseña ingresada con el hash encriptado
    const passwordCorrecta = await bcrypt.compare(password, usuarioExiste.password);

    if (!passwordCorrecta) {
      return res.status(401).json({ 
        tipoError: 'CLAVE_INCORRECTA', 
        mensaje: 'La contraseña es incorrecta.' 
      });
    }

    // 3. Si todo es correcto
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