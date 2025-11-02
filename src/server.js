import dotenv from 'dotenv';
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import moment from 'moment';

// DataBase / Schemas
import { connectDB } from './db.js';
import Usuario from './models/usuarios.js';

// Services
import { createPropietario, getAllProp} from './services/usuarios.service.js';
import { createVehiculo, getVehiculoByMatricula } from './services/vehiculos.service.js';
import { createTurno, getTurnoById, getAllTurnos } from './services/turnosService.js';

// Middlewares
import { requestId } from './middlewares/requestId.js';
import { logger } from './middlewares/logger.js';
import { notFound, errorHandler } from './middlewares/errors.js';

dotenv.config();
const app = express();
app.use(express.json());
app.use(requestId);
app.use(logger);

//const m = moment.tz(date, 'DD/MM/YY HH:mm', true, 'America/Argentina/Buenos_Aires');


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

app.get('/api/v1/propietarios', async (req, res, next) => {

    try {
        const prop = await getAllProp();
        res.status(200).json(prop);
    } catch(err) {
        next(err);
    }
})


app.post('/api/v1/vehiculos', async (req, res, next) => {

    try {
        const vehiculo = await createVehiculo(req.body);
        res.status(201).json({ id: vehiculo._id });
    } catch(err) {
        next(err);
    }
});

app.get('/api/v1/vehiculos/:matricula', async (req, res, next) => {
    try {
        const vehiculo = await getVehiculoByMatricula(req.params.matricula);
        res.status(200).json(vehiculo);
    } catch(err) {
        next(err);
    }
})


app.post('/api/v1/turnos', async (req, res, next) => {

    try {
        const reserva = await createTurno(req.body);
        res.status(201).json(reserva);
    } catch(err) {
        next(err);
    }
});


app.get('/api/v1/turnos', async (req, res, next) => {

    try {
        const turnos = await getAllTurnos();
        res.status(200).json(turnos);
    } catch(err) {
        throw err;
    }

})


// Errors Handlers
app.use(notFound);
app.use(errorHandler);


const port = process.env.PORT || 8080;
await connectDB(process.env.MONGODB_URI);
app.listen(port, () => console.log(`Server listening on port ${port}`));

