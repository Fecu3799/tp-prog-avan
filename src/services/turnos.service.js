import mongoose from 'mongoose';
import Turno from '../models/turnos.js';
import Vehiculo from '../models/vehiculos.js';
import { makeError } from '../utils/makeError.js';
import { getVehiculoById } from './vehiculos.service.js';
import { parse_ddmmyy_toDate, parse_date_toDDMMYY, validateTurno } from '../utils/parseDate.js';

// helpers
const isValidObjectId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);
const normMatricula = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');

// Validar turno con vehiculo repetido
async function duplicatedVehiculoInTurno(idVehiculo) {
    const exists = await Turno.find({vehiculoId: idVehiculo, estadoTurno: 'SOLICITADO'}).lean();
    if(exists.length > 0) return true;
    return false;
}


export async function createTurno(reqBody) {
    const { fechaHora, estado, vehiculoId } = reqBody || {};

    try {
        // Presencia de campos
        if(!vehiculoId ) makeError('vehiculoId es requerido', 400);
        if(!isValidObjectId(vehiculoId)) makeError('El id del vehiculo es incorrecto', 400);
        if(!fechaHora) makeError('Fecha y hora es requerida', 400);

        // Fecha/hora valida
        const fechaHoraTurno = parse_ddmmyy_toDate(fechaHora);
        if(!fechaHoraTurno) makeError('Fecha/hora invalida. Formato correcto => dd/mm/yy HH:mm');

        const vehiculo = await getVehiculoById(vehiculoId);

        // Vehiculo en multiples turnos
        const dup = await duplicatedVehiculoInTurno(vehiculo.id);
        if(dup) makeError('El vehiculo ya tiene un turno en estado pendiente', 409);

        // Normalizacion de matricula
        vehiculo.matricula = normMatricula(vehiculo.matricula);
        
        const turnoValido = await validateTurno(fechaHoraTurno, { slotMin: 60, vehiculoId: String(vehiculoId) });
        if(!turnoValido) makeError('El horario solicitado se solapa con otro turno', 409);
        
        const estadoTurno = estado ?? 'SOLICITADO';

        const turno = await Turno.create({
            fechaHora: fechaHoraTurno,
            estadoTurno: estadoTurno,
            vehiculoId: vehiculoId,
        });

        return {
            id: String(turno._id),
            fechaHora: parse_date_toDDMMYY(turno.fechaHora),
            vehiculo: `${vehiculo.marca} ${vehiculo.modelo}`,
            matricula: vehiculo.matricula,
            estado: turno.estadoTurno
        }
    } catch(err) {
        throw err;
    }
}


export async function getTurnoById(turnoId) {
    try {
        if(typeof turnoId !== 'string' || !mongoose.Types.ObjectId.isValid(turnoId)) {
        makeError('turnoId invalido', 400);
        }

        const turno = await Turno.findById(turnoId).lean();
        if(!turno) makeError('Turno no encontrado', 404);

        return {
            id: String(turno._id),
            fechaHora: parse_date_toDDMMYY(turno.fechaHora),
            vehiculoId: turno.vehiculoId
        }
    } catch(err) {
        throw err;
    }
}


export async function getAllTurnos() {
    const turnos = await Turno.find({}).lean();
    if(!turnos || turnos.length === 0) return [];

    return turnos.map(t => ({
        id: String(t._id),
            fechaHora: parse_date_toDDMMYY(t.fechaHora),
            estadoTurno: t.estadoTurno,
            vehiculoId: String(t.vehiculoId)
    }));
}


// Confirmar turno por INSPECTOR
export async function confirmarTurnoInspector(turnoId) {
    try {
        if(typeof turnoId !== 'string' || !mongoose.Types.ObjectId.isValid(turnoId)) {
            makeError('turnoId invalido', 400);
        }

        const turno = await Turno.findById(turnoId).lean();
        if(!turno) makeError('Turno no encontrado', 404);
        if(turno.estadoTurno !== 'SOLICITADO') makeError('Solo puede confirmarse un turno SOLICITADO', 409);

        const actualizado = await Turno.findByIdAndUpdate(
            turnoId,
            { estadoTurno: 'CONFIRMADO' },
            { new: true }
        ).lean();

        return {
            id: String(actualizado._id),
            fechaHora: parse_date_toDDMMYY(actualizado.fechaHora),
            estadoTurno: actualizado.estadoTurno,
            vehiculoId: String(actualizado.vehiculoId)
        }
    } catch(err) {
        throw err;
    }
}

// Rechazar turno por INSPECTOR
export async function rechazarTurnoInspector(turnoId) {
    try {
        if(typeof turnoId !== 'string' || !mongoose.Types.ObjectId.isValid(turnoId)) {
            makeError('turnoId invalido', 400);
        }

        const turno = await Turno.findById(turnoId).lean();
        if(!turno) makeError('Turno no encontrado', 404);
        if(turno.estadoTurno !== 'SOLICITADO') makeError('Solo puede rechazarse un turno SOLICITADO', 409);

        const actualizado = await Turno.findByIdAndUpdate(
            turnoId,
            { estadoTurno: 'RECHAZADO' },
            { new: true }
        ).lean();

        return {
            id: String(actualizado._id),
            fechaHora: parse_date_toDDMMYY(actualizado.fechaHora),
            estadoTurno: actualizado.estadoTurno,
            vehiculoId: String(actualizado.vehiculoId)
        }
    } catch(err) {
        throw err;
    }
}

// Cancelar turno por INSPECTOR (SOLICITADO o CONFIRMADO -> CANCELADO)
export async function cancelarTurnoInspector(turnoId) {
    try {
        if(typeof turnoId !== 'string' || !mongoose.Types.ObjectId.isValid(turnoId)) {
            makeError('turnoId invalido', 400);
        }

        const turno = await Turno.findById(turnoId).lean();
        if(!turno) makeError('Turno no encontrado', 404);
        if(turno.estadoTurno !== 'SOLICITADO' && turno.estadoTurno !== 'CONFIRMADO') {
            makeError('Solo puede cancelarse un turno SOLICITADO o CONFIRMADO', 409);
        }

        const actualizado = await Turno.findByIdAndUpdate(
            turnoId,
            { estadoTurno: 'CANCELADO' },
            { new: true }
        ).lean();

        return {
            id: String(actualizado._id),
            fechaHora: parse_date_toDDMMYY(actualizado.fechaHora),
            estadoTurno: actualizado.estadoTurno,
            vehiculoId: String(actualizado.vehiculoId)
        };
    } catch(err) {
        throw err;
    }
}

// Disponibilidad diaria: slots de 60 min entre 08:00 y 14:00
export async function getDisponibilidadDia(fecha, { slotMin = 60 } = {}) {
    if (!fecha) makeError('fecha es requerida (DD/MM/YY)', 400);
    const start = parse_ddmmyy_toDate(`${fecha} 00:00`);
    const end = parse_ddmmyy_toDate(`${fecha} 23:59`);
    if(!start || !end) makeError('Formato de fecha invalido (DD/MM/YY)', 400);

    const d = start.getDay();
    if(d === 0 || d === 6) makeError('Disponible solo de Lunes a Viernes', 400);

    // Validación de fecha futura y recorte de slots si es hoy
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    if (start < todayStart) makeError('La fecha debe ser futura', 400);
    
    let cutoffMins = 8 * 60; // por defecto 08:00
    if (start.getTime() === todayStart.getTime()) {
        const nowMins = now.getHours() * 60 + now.getMinutes();
        if (nowMins < 8 * 60) cutoffMins = 8 * 60;
        else if (nowMins >= 14 * 60) cutoffMins = 14 * 60; // no mostrar slots
        else cutoffMins = Math.ceil((nowMins + 1) / 60) * 60; // siguiente hora
    }

    const turnos = await Turno.find({ 
        fechaHora: { $gte: start, $lte: end },
        estadoTurno: { $in: ['SOLICITADO', 'CONFIRMADO'] }
    }).lean();
    const ocupadosSet = new Set((turnos || [])
        .map(t => parse_date_toDDMMYY(t.fechaHora))
        .filter(Boolean)
        .map(s => s.split(' ')[1]) // HH:mm
    );

    const slots = {};
    const startLoop = Math.max(8 * 60, cutoffMins);
    for(let mins = startLoop; mins < 14*60; mins += slotMin) {
        const hh = String(Math.floor(mins/60)).padStart(2, '0');
        const mm = String(mins % 60).padStart(2, '0');
        const hhmm = `${hh}:${mm}`;
        slots[hhmm] = ocupadosSet.has(hhmm) ? 'OCUPADO' : 'LIBRE';
    }

    return { fecha, slotMin, slots };
}
