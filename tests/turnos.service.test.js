/** @jest-environment node */
import { jest } from '@jest/globals';
// Jest ESM mocking: we mock dependencies before importing the module under test

const turnosStore = { byId: new Map(), list: [] };

const makeTurnoDoc = (doc) => ({
  ...doc,
  lean: async () => doc,
});

const TurnoMock = {
  __setFindResult(arr) { this._findResult = arr; },
  __setFindOneResult(obj) { this._findOneResult = obj; },
  __setById(doc) { this._byId = doc; },
  __reset() {
    this._findResult = [];
    this._findOneResult = null;
    this._byId = null;
    turnosStore.byId.clear();
    turnosStore.list = [];
  },
  find() { return { lean: async () => this._findResult || [] }; },
  findOne() { return { lean: async () => this._findOneResult || null }; },
  findById(id) { return { lean: async () => this._byId && (this._byId._id === id ? this._byId : null) }; },
  findByIdAndUpdate(id, update) {
    const updated = { _id: id, fechaHora: new Date(), vehiculoId: 'veh1', estadoTurno: update.estadoTurno };
    return { lean: async () => updated };
  },
  async create(doc) {
    const created = { _id: 't1', ...doc };
    turnosStore.byId.set('t1', created);
    turnosStore.list.push(created);
    return created;
  },
};

const VehiculosServiceMock = {
  getVehiculoById: async (id) => ({ id, matricula: ' ab 123 cd ', marca: 'Ford', modelo: 'Fiesta' }),
};

// Mock Turno model and vehiculos.service used by the service under test
jest.unstable_mockModule('../src/models/turnos.js', () => ({ default: TurnoMock }));
jest.unstable_mockModule('../src/services/vehiculos.service.js', () => (VehiculosServiceMock));

// Now import the module under test (after mocks are in place)
const svc = await import('../src/services/turnos.service.js');

describe('TurnoService', () => {
  beforeEach(() => {
    TurnoMock.__reset();
  });

  test('HappyTest: crea turno válido con matrícula normalizada y estado SOLICITADO', async () => {
    // No duplicados ni solapamientos
    TurnoMock.__setFindResult([]);
    TurnoMock.__setFindOneResult(null);

    const body = { fechaHora: '09/11/40 10:00', vehiculoId: '507f191e810c19729de860ea' };
    const res = await svc.createTurno(body);

    expect(res).toMatchObject({
      id: expect.any(String),
      fechaHora: '09/11/40 10:00',
      vehiculo: 'Ford Fiesta',
      matricula: 'AB123CD',
      estado: 'SOLICITADO',
    });
  });

  test('rechaza creación si minutos no son 00', async () => {
    TurnoMock.__setFindResult([]);
    TurnoMock.__setFindOneResult(null);

    const body = { fechaHora: '09/11/40 10:30', vehiculoId: '507f191e810c19729de860ea' };
    await expect(svc.createTurno(body)).rejects.toMatchObject({ status: 400 });
  });

  test('rechaza creación si hay solapamiento en el slot', async () => {
    TurnoMock.__setFindResult([]);
    // validateTurno verá un clash si findOne devuelve documento
    TurnoMock.__setFindOneResult({ _id: 'x' });

    const body = { fechaHora: '09/11/40 11:00', vehiculoId: '507f191e810c19729de860ea' };
    await expect(svc.createTurno(body)).rejects.toMatchObject({ status: 409 });
  });

  test('rechaza creación si el vehículo ya tiene un turno SOLICITADO', async () => {
    // duplicatedVehiculoInTurno usa Turno.find()
    TurnoMock.__setFindResult([{ _id: 'tPrev' }]);
    TurnoMock.__setFindOneResult(null);

    const body = { fechaHora: '09/11/40 12:00', vehiculoId: '507f191e810c19729de860ea' };
    await expect(svc.createTurno(body)).rejects.toMatchObject({ status: 409 });
  });

  test('confirma turno SOLICITADO', async () => {
    const turno = { _id: '507f191e810c19729de860ea', fechaHora: new Date('2040-11-09T10:00:00Z'), vehiculoId: 'veh1', estadoTurno: 'SOLICITADO' };
    TurnoMock.__setById(turno);

    const res = await svc.confirmarTurnoInspector('507f191e810c19729de860ea');
    expect(res).toMatchObject({ id: '507f191e810c19729de860ea', estadoTurno: 'CONFIRMADO', vehiculoId: 'veh1' });
  });

  test('no permite confirmar si no está SOLICITADO', async () => {
    const turno = { _id: '507f191e810c19729de860ea', fechaHora: new Date('2040-11-09T10:00:00Z'), vehiculoId: 'veh1', estadoTurno: 'CONFIRMADO' };
    TurnoMock.__setById(turno);

    await expect(svc.confirmarTurnoInspector('507f191e810c19729de860ea')).rejects.toMatchObject({ status: 409 });
  });

  test('rechaza turno SOLICITADO', async () => {
    const turno = { _id: '507f191e810c19729de860ea', fechaHora: new Date('2040-11-09T10:00:00Z'), vehiculoId: 'veh1', estadoTurno: 'SOLICITADO' };
    TurnoMock.__setById(turno);

    const res = await svc.rechazarTurnoInspector('507f191e810c19729de860ea');
    expect(res).toMatchObject({ id: '507f191e810c19729de860ea', estadoTurno: 'RECHAZADO', vehiculoId: 'veh1' });
  });
});
