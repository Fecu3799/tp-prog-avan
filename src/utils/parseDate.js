import moment from 'moment';
import Turno from '../models/turnos.js';
import { makeError } from './makeError.js';

moment.parseTwoDigitYear = (date) => parseInt(date, 10) + 2000;

// dd/mm/yy -> Date
export function parse_ddmmyy_toDate(date) {
    const m = moment(date, 'DD/MM/YY HH:mm', true);
    return m.isValid() ? m.toDate() : null;
}

// Date -> dd/mm/yy HH:mm
export function parse_date_toDDMMYY(date) {
    const m = moment(date);
    return m.isValid() ? m.format('DD/MM/YY HH:mm') : null;
}


// Fecha/Hora valida sin solapamiento
export async function validateTurno(fecha, {slotMin = 60, vehiculoId = null} = {}) {
    if (!(fecha instanceof Date) || Number.isNaN(+fecha)) makeError('Fecha invalida', 400);
    if(fecha <= new Date()) makeError('La fecha debe ser futura', 400);

    const d = fecha.getDay();
    if(d === 0 || d === 6) makeError('Disponible solo de Lunes a Viernes', 400);

    const mins = fecha.getHours() * 60 + fecha.getMinutes();
    if(mins < 8 * 60 || mins >= 14 * 60) makeError('Horario de 08:00 a 14:00', 400);
    // Alineación a slots de 60 minutos: mm = 00
    if (fecha.getMinutes() !== 0) makeError('Los turnos deben iniciar en hora exacta (mm=00)', 400);

    const slotMs = slotMin * 60000;
    const from = new Date(fecha.getTime() - slotMs + 1);
    const to = new Date(fecha.getTime() + slotMs - 1);

    const q = { fechaHora: { $gte: from, $lte: to }};
    if(vehiculoId) q.vehiculoId = vehiculoId;

    const clash = await Turno.findOne(q).lean();
    if(clash) return false;

    return true;
}
