// =============================================
// IMPORTAR TODOS LOS PAQUETES
// =============================================
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// =============================================
// CONFIGURAR MIDDLEWARES
// =============================================
app.use(cors());
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// =============================================
// CONECTAR A MONGODB
// =============================================
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Conectado a MongoDB'))
    .catch(err => console.log('❌ Error conectando a MongoDB:', err));

// =============================================
// CREAR LOS ESQUEMAS (MODELOS)
// =============================================

// Esquema para USUARIO
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true
    }
});

// Esquema para EJERCICIO
const exerciseSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    duration: {
        type: Number,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    }
});

// Crear los modelos
const User = mongoose.model('User', userSchema);
const Exercise = mongoose.model('Exercise', exerciseSchema);

// =============================================
// RUTAS DE LA API
// =============================================

// RUTA PRINCIPAL - Mostrar página HTML
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/views/index.html');
});

// CREAR NUEVO USUARIO
// POST /api/users
app.post('/api/users', async (req, res) => {
    try {
        const username = req.body.username;
        const newUser = new User({ username: username });
        const savedUser = await newUser.save();

        res.json({
            username: savedUser.username,
            _id: savedUser._id
        });
    } catch (error) {
        res.json({ error: error.message });
    }
});

// OBTENER TODOS LOS USUARIOS
// GET /api/users
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find({}).select('username _id');
        res.json(users);
    } catch (error) {
        res.json({ error: error.message });
    }
});

// AGREGAR EJERCICIO A UN USUARIO
// POST /api/users/:_id/exercises
app.post('/api/users/:_id/exercises', async (req, res) => {
    try {
        const userId = req.params._id;
        const { description, duration, date } = req.body;

        // Buscar el usuario
        const user = await User.findById(userId);
        if (!user) {
            return res.json({ error: 'Usuario no encontrado' });
        }

        // Determinar la fecha
        let exerciseDate;
        if (date && date !== '') {
            exerciseDate = new Date(date);
        } else {
            exerciseDate = new Date();
        }

        // Crear el ejercicio
        const newExercise = new Exercise({
            userId: userId,
            description: description,
            duration: parseInt(duration),
            date: exerciseDate
        });

        await newExercise.save();

        // Responder
        res.json({
            _id: user._id,
            username: user.username,
            description: newExercise.description,
            duration: newExercise.duration,
            date: newExercise.date.toDateString()
        });
    } catch (error) {
        res.json({ error: error.message });
    }
});

// OBTENER LOG DE EJERCICIOS
// GET /api/users/:_id/logs
app.get('/api/users/:_id/logs', async (req, res) => {
    try {
        const userId = req.params._id;
        const { from, to, limit } = req.query;

        // Buscar el usuario
        const user = await User.findById(userId);
        if (!user) {
            return res.json({ error: 'Usuario no encontrado' });
        }

        // Construir la consulta
        let query = { userId: userId };

        // Filtros de fecha
        if (from || to) {
            query.date = {};
            if (from) {
                query.date.$gte = new Date(from);
            }
            if (to) {
                query.date.$lte = new Date(to);
            }
        }

        // Buscar ejercicios
        let exercisesQuery = Exercise.find(query).select('description duration date -_id');

        if (limit) {
            exercisesQuery = exercisesQuery.limit(parseInt(limit));
        }

        const exercises = await exercisesQuery.exec();

        // Formatear el log
        const log = exercises.map(exercise => ({
            description: exercise.description,
            duration: exercise.duration,
            date: exercise.date.toDateString()
        }));

        // Responder
        res.json({
            _id: user._id,
            username: user.username,
            count: log.length,
            log: log
        });
    } catch (error) {
        res.json({ error: error.message });
    }
});

// =============================================
// INICIAR EL SERVIDOR
// =============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});