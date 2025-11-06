/** @jest-environment node */
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB } from '../../src/db.js';
import { createApp } from '../../src/server.js';
import Usuario from '../../src/models/usuarios.js';
import Turno from '../../src/models/turnos.js';

describe('Integración - Turnos', () => {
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

  async function crearPropietarioVehiculo() {
    const prop = await request(app).post('/api/v1/propietarios').send({
      nombre: 'Juan', apellido: 'Pérez', email: `jp_${Date.now()}@mail.com`, telefono: '11-2222-3333'
    }).expect(201);
    const propietarioId = prop.body.id;

    const veh = await request(app).post('/api/v1/vehiculos').send({
      matricula: ' ab 123 cd ', marca: 'Ford', modelo: 'Fiesta', anio: 2015, propietarioId
    }).expect(201);
    return { propietarioId, vehiculoId: veh.body.id };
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

  test('flujo: crear turno SOLICITADO y confirmar por inspector', async () => {
    const { vehiculoId } = await crearPropietarioVehiculo();

    const turno = await request(app).post('/api/v1/turnos').send({
      fechaHora: '09/11/40 10:00',
      vehiculoId
    }).expect(201);
    expect(turno.body.estado).toBe('SOLICITADO');

    const conf = await request(app)
      .patch(`/api/v1/turnos/${turno.body.id}/confirmar`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(conf.body.estadoTurno).toBe('CONFIRMADO');
  });

  test('rechazar turno SOLICITADO por inspector', async () => {
    const { vehiculoId } = await crearPropietarioVehiculo();
    const t = await request(app).post('/api/v1/turnos').send({ fechaHora: '09/11/40 11:00', vehiculoId }).expect(201);

    const rej = await request(app)
      .patch(`/api/v1/turnos/${t.body.id}/rechazar`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(rej.body.estadoTurno).toBe('RECHAZADO');
  });

  test('no permite solapar turno para mismo vehículo en mismo horario', async () => {
    const { vehiculoId } = await crearPropietarioVehiculo();
    await request(app).post('/api/v1/turnos').send({ fechaHora: '09/11/40 12:00', vehiculoId }).expect(201);
    await request(app).post('/api/v1/turnos').send({ fechaHora: '09/11/40 12:00', vehiculoId }).expect(409);
  });
});