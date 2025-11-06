/** @jest-environment node */
import { jest } from '@jest/globals';
// Mocks para el modelo Turno
const TurnoMock = {
  _findQuery: null,
  _result: [],
  __setResult(arr) { this._result = arr; },
  __reset() { this._findQuery = null; this._result = []; },
  find(q) { 
    this._findQuery = q; 
    return { 
      lean: async () => {
        let out = this._result;
        const estados = q && q.estadoTurno && q.estadoTurno.$in;
        if (Array.isArray(estados)) {
          out = out.filter(d => estados.includes(d.estadoTurno));
        }
        return out;
      }
    }; 
  },
};

jest.unstable_mockModule('../src/models/turnos.js', () => ({ default: TurnoMock }));

const { getDisponibilidadDia } = await import('../src/services/turnos.service.js');

describe('Disponibilidad - TurnoService', () => {
  beforeEach(() => {
    TurnoMock.__reset();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('recorta slots al siguiente en la hora si la fecha es hoy y estamos dentro de 08-14', async () => {
    // Fijamos ahora: 2040-11-09 08:45 local
    jest.setSystemTime(new Date(2040, 10, 9, 8, 45, 0));

    // Turnos ocupados a las 10:00 (CONFIRMADO) y 12:00 (SOLICITADO)
    TurnoMock.__setResult([
      { _id: 'a', fechaHora: new Date(2040, 10, 9, 10, 0, 0), estadoTurno: 'CONFIRMADO' },
      { _id: 'b', fechaHora: new Date(2040, 10, 9, 12, 0, 0), estadoTurno: 'SOLICITADO' },
      { _id: 'c', fechaHora: new Date(2040, 10, 9, 11, 0, 0), estadoTurno: 'RECHAZADO' }, // no ocupa
    ]);

    const data = await getDisponibilidadDia('09/11/40', { slotMin: 60 });

    // Espera que liste desde 09:00 hasta 13:00 (8..13) y marque ocupados
    expect(Object.keys(data.slots)[0]).toBe('09:00');
    expect(data.slots['09:00']).toBe('LIBRE');
    expect(data.slots['10:00']).toBe('OCUPADO');
    expect(data.slots['11:00']).toBe('LIBRE');
    expect(data.slots['12:00']).toBe('OCUPADO');
    expect(data.slots['13:00']).toBe('LIBRE');
  });

  test('fecha pasada devuelve 400', async () => {
    // Hoy: 2040-11-10
    jest.setSystemTime(new Date(2040, 10, 10, 9, 0, 0));
    await expect(getDisponibilidadDia('09/11/40', { slotMin: 60 })).rejects.toMatchObject({ status: 400 });
  });

  test('fecha futura lista todos los slots 08:00..13:00', async () => {
    // Hoy: 2040-11-08; fecha consultada: 2040-11-09
    jest.setSystemTime(new Date(2040, 10, 8, 9, 0, 0));
    TurnoMock.__setResult([]);

    const data = await getDisponibilidadDia('09/11/40', { slotMin: 60 });
    const keys = Object.keys(data.slots);
    expect(keys).toEqual(['08:00', '09:00', '10:00', '11:00', '12:00', '13:00']);
    keys.forEach(k => expect(data.slots[k]).toBe('LIBRE'));
  });
});
