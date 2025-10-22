import dotenv from 'dotenv';
import express from 'express';
import { connectDB } from './db.js'; 
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Usuario from './models/usuarios.js';


dotenv.config();
const app = express();
app.use(express.json());

app.use((req, res, next) => {
    req.traceId = Math.random().toString(16).slice(2, 8);
    res.set('X-Request-Id', req.traceId);
    next();
});

app.use((req, res, next) => {
    const time = Date.now();
    console.log(req.traceId, req.method, req.originalUrl);
    res.on('finish', () => console.log(req.traceId, res.statusCode, Date.now() - time, 'ms'));
    next();
});


app.get('/api/v1/ping', (_req, res) => res.json({ ok: true}));

app.post('/api/v1/auth/login', async (req, res, next) => {

    try {
        const { email, password } = req.body || {};
        if (!email || !password) return res.status(400).json({ error: 'Email y password son requeridos' });

        // Trae también el hash (select:false en el schema)
        const user = await Usuario.findOne({ email, rol: 'INSPECTOR' }).select('+passwordHash').lean(false);
        if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return res.status(401).json({ error: 'Credenciales inválidas' });

        const token = jwt.sign(
          { sub: String(user._id), rol: user.rol },
          process.env.JWT_SECRET,
          { expiresIn: '8h' }
        );

        res.status(200).json({ token });

    } catch (error) {
        next(error);
    }
});


app.post('/api/v1/propietarios', async (req, res, next) => {

    try {
        const id = await createPropietario(req.body);
        res.status(201).json({ id });
    } catch(err) {
        next(err);
    }
});


app.post('/api/v1/vehiculos', async (req, res, next) => {

    try {
        const id = await createVehiculo(req.body);
        res.status(201).json({ id: newVehiculo._id });
    } catch(err) {
        next(err);
    }
});


app.use((req, res) => {
    res.status(404).json({
        status: 404,
        title: 'Recurso no encontrado',
        detail: `Ruta o path inexistente: ${req.method} ${req.originalUrl}`,
        traceId: req.traceId,
    });
});

app.use((err, req, res, next) => {
    const status = err.status || 500;
    console.error('ERROR', req.traceId, err);
    res.status(status).json({
        status,
        title: err.title || 'Error interno del servidor',
        detail: err.message || 'Algo falló',
        traceId: req.traceId,
    });
});

await Usuario.syncIndexes();

const port = process.env.PORT || 8080;
await connectDB(process.env.MONGODB_URI);
app.listen(port, () => console.log(`Server listening on port ${port}`));

