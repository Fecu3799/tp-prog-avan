/** @jest-environment node */
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB } from '../../src/db.js';
import Turno from '../../src/models/turnos.js';
import { createApp } from '../../src/server.js';

describe('Integración - Disponibilidad', () => {
  let mongod;
  let app;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await connectDB(uri);
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  test('lista slots 08:00..13:00 y marca ocupados por SOLICITADO/CONFIRMADO', async () => {
    // Fecha futura: 2040-11-09 (viernes)
    const date = new Date(2040, 10, 9);
    const mkDate = (h) => new Date(2040, 10, 9, h, 0, 0, 0);

    // Ocupados a 10:00 (CONFIRMADO) y 12:00 (SOLICITADO)
    await Turno.create({ fechaHora: mkDate(10), estadoTurno: 'CONFIRMADO', vehiculoId: new mongoose.Types.ObjectId() });
    await Turno.create({ fechaHora: mkDate(12), estadoTurno: 'SOLICITADO', vehiculoId: new mongoose.Types.ObjectId() });

    // RECHAZADO no ocupa
    await Turno.create({ fechaHora: mkDate(11), estadoTurno: 'RECHAZADO', vehiculoId: new mongoose.Types.ObjectId() });

    const res = await request(app)
      .get('/api/v1/disponibilidad')
      .query({ fecha: '09/11/40' })
      .expect(200);

    expect(res.body.slotMin).toBe(60);
    expect(Object.keys(res.body.slots)).toEqual(['08:00', '09:00', '10:00', '11:00', '12:00', '13:00']);
    expect(res.body.slots['10:00']).toBe('OCUPADO');
    expect(res.body.slots['12:00']).toBe('OCUPADO');
    expect(res.body.slots['11:00']).toBe('LIBRE');
  });
});

