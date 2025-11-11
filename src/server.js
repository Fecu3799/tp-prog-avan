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
import { createTurno, getTurnoById, getAllTurnos, 
         confirmarTurnoInspector, rechazarTurnoInspector, cancelarTurnoInspector,
         getDisponibilidadDia } from './services/turnos.service.js';
import { crearChequeo, getChequeoByTurnoId } from './services/chequeos.service.js';

// Middlewares
import { requestId } from './middlewares/requestId.js';
import { logger } from './middlewares/logger.js';
import { notFound, errorHandler } from './middlewares/errors.js';
import { requireInspector } from './middlewares/auth.js';

dotenv.config();

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(requestId);
  app.use(logger);

  //const m = moment.tz(date, 'DD/MM/YY HH:mm', true, 'America/Argentina/Buenos_Aires');

  app.get('/api/v1/ping', (_req, res) => res.json({ ok: true}));


  // PROPIETARIOS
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
  });


  // VEHICULOS
  app.post('/api/v1/vehiculos', async (req, res, next) => {

    try {
        const vehiculoId = await createVehiculo(req.body);
        res.status(201).json({ id: vehiculoId });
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
  });


   // DISPONIBILIDAD (08:00-14:00, slots de 60min)
  app.get('/api/v1/disponibilidad', async (req, res, next) => {
    try {
        const { fecha } = req.query || {};
        const data = await getDisponibilidadDia(fecha, { slotMin: 60 });
        res.status(200).json(data);
    } catch (err) {
        next(err);
    }
  });


  //TURNOS
  app.post('/api/v1/turnos', async (req, res, next) => {

    try {
        const reserva = await createTurno(req.body);
        res.status(201).json(reserva);
    } catch(err) {
        next(err);
    }
  });



  // INSPECTOR

  // Auth login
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


  // Consultar todos los turnos
  app.get('/api/v1/turnos', requireInspector, async (req, res, next) => {

    try {
        const turnos = await getAllTurnos();
        res.status(200).json(turnos);
    } catch(err) {
        next(err);
    }

  });

  
  // Confirmar turno
  app.patch('/api/v1/turnos/:id/confirmar', requireInspector, async (req, res, next) => {
    try {
        const data = await confirmarTurnoInspector(req.params.id);
        res.status(200).json(data);
    } catch (err) {
        next(err);
    }
  });

  // Rechazar turno
  app.patch('/api/v1/turnos/:id/rechazar', requireInspector, async (req, res, next) => {
      try {
          const data = await rechazarTurnoInspector(req.params.id);
          res.status(200).json(data);
      } catch (err) {
          next(err);
      }
  });

  // Cancelar turno
  app.patch('/api/v1/turnos/:id/cancelar', requireInspector, async (req, res, next) => {
      try {
          const data = await cancelarTurnoInspector(req.params.id);
          res.status(200).json(data);
      } catch (err) {
          next(err);
      }
  });


  // CHEQUEOS
  app.post('/api/v1/chequeos', requireInspector, async (req, res, next) => {
    try {
        const inspectorId = req.user.id;
        const data = await crearChequeo(req.body, inspectorId);
        res.status(201).json(data);
    } catch(err) {
        next(err);
    }
  });

  app.get('/api/v1/chequeos/:turnoId', requireInspector, async (req, res, next) => {
    try {
        const data = await getChequeoByTurnoId(req.params.turnoId);
        res.status(200).json(data);
    } catch (err) {
        next(err);
    }
  });



  // Errors Handlers
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const port = process.env.PORT || 8080;
if (process.env.NODE_ENV !== 'test') {
  await connectDB(process.env.MONGODB_URI);
  const app = createApp();
  app.listen(port, () => console.log(`Server listening on port ${port}`));
}

