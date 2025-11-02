import mongoose from 'mongoose';
import Turno from '../models/turnos.js';
import { makeError } from '../utils/makeError.js';
import { getVehiculoById } from './vehiculos.service.js';
import { parse_ddmmyy_toDate, parse_date_toDDMMYY, validateTurno } from '../utils/parseDate.js';

// helpers
const isValidObjectId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);
const normMatricula = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');

export async function createTurno(reqBody) {
    const { fechaHora, estado, vehiculoId } = reqBody || {};

    try {
        // Presencia de campos
        if(!vehiculoId ) makeError('vehiculoId es requerido', 400);
        if(!isValidObjectId(vehiculoId)) makeError('El id del vehiculo es incorrecto', 400);
        if(!fechaHora) makeError('Fecha y hora es requerida', 400);
        
        const vehiculo = await getVehiculoById(vehiculoId);
        

        // Normalizacion de matricula
        vehiculo.matricula = normMatricula(vehiculo.matricula);

        // Fecha/hora valida
        const fechaHoraTurno = parse_ddmmyy_toDate(fechaHora);
        if(!fechaHoraTurno) makeError('Fecha/hora invalida. Formato correcto => dd/mm/yy HH:mm');
        
        await validateTurno(fechaHoraTurno, { slotMin: 30, vehiculoId: String(vehiculoId) });
        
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
            estadoTurno: t.estadoTurnos,
            vehiculoId: String(t.vehiculoId)
    }));
}