/** @jest-environment node */
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB } from '../../src/db.js';
import { createApp } from '../../src/server.js';
import Usuario from '../../src/models/usuarios.js';
import Turno from '../../src/models/turnos.js';

describe('Integración - Chequeos', () => {
  let mongod;
  let app;
  let token;

  async function crearInspectorYLogin() {
    const email = `insp_${Date.now()}@test.local`;
    const password = 'secret123';
    const passwordHash = await bcrypt.hash(password, 10);
    await Usuario.create({ nombre: 'Insp', apellido: 'Uno', email, telefono: '123456789', rol: 'INSPECTOR', passwordHash });
    const res = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
    return res.body.token;
  }

  async function crearPropYVehiculo() {
    const prop = await request(app).post('/api/v1/propietarios').send({
      nombre: 'Ana', apellido: 'García', email: `ag_${Date.now()}@mail.com`, telefono: '11-9999-0000'
    }).expect(201);
    const propietarioId = prop.body.id;
    const veh = await request(app).post('/api/v1/vehiculos').send({
      matricula: 'cd 456 ef', marca: 'VW', modelo: 'Gol', anio: 2012, propietarioId
    }).expect(201);
    return { propietarioId, vehiculoId: veh.body.id };
  }

  async function crearYConfirmarTurno(vehiculoId, token, hora = '10:00') {
    const t = await request(app).post('/api/v1/turnos').send({ fechaHora: `09/11/40 ${hora}`, vehiculoId }).expect(201);
    await request(app).patch(`/api/v1/turnos/${t.body.id}/confirmar`).set('Authorization', `Bearer ${token}`).expect(200);
    return t.body.id;
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    token = await crearInspectorYLogin();
  });

  test('crea chequeo SEGURO (>=40 y todos >=5) y marca turno COMPLETADO', async () => {
    const { vehiculoId } = await crearPropYVehiculo();
    const turnoId = await crearYConfirmarTurno(vehiculoId, token, '09:00');

    const detalle = Array.from({ length: 8 }, (_, i) => ({ punto: i + 1, puntaje: 5 }));
    const res = await request(app)
      .post('/api/v1/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({ turnoId, detalle, observaciones: 'Todo ok' })
      .expect(201);

    expect(res.body.estadoChequeo).toBe('SEGURO');

    const tDb = await Turno.findById(turnoId).lean();
    expect(tDb.estadoTurno).toBe('COMPLETADO');
  });

  test('crea chequeo RECHAZADO si algún puntaje < 5', async () => {
    const { vehiculoId } = await crearPropYVehiculo();
    const turnoId = await crearYConfirmarTurno(vehiculoId, token, '10:00');

    const detalle = Array.from({ length: 8 }, (_, i) => ({ punto: i + 1, puntaje: 5 }));
    detalle[3].puntaje = 4; // uno menor a 5

    const res = await request(app)
      .post('/api/v1/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({ turnoId, detalle, observaciones: 'Faro bajo' })
      .expect(201);

    expect(res.body.estadoChequeo).toBe('RECHAZADO');
  });

  test('no permite más de un chequeo por turno', async () => {
    const { vehiculoId } = await crearPropYVehiculo();
    const turnoId = await crearYConfirmarTurno(vehiculoId, token, '11:00');

    const detalle = Array.from({ length: 8 }, (_, i) => ({ punto: i + 1, puntaje: 5 }));
    await request(app)
      .post('/api/v1/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({ turnoId, detalle, observaciones: 'Ok' })
      .expect(201);

    await request(app)
      .post('/api/v1/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({ turnoId, detalle, observaciones: 'Duplicado' })
      .expect(409);
  });
});

