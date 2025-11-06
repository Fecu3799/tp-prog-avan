import mongoose from 'mongoose';
import Chequeo from '../models/chequeos.js';
import Turno from '../models/turnos.js';
import { makeError } from '../utils/makeError.js';
import { parse_date_toDDMMYY } from '../utils/parseDate.js';

const isValidObjectId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);

function validarDetalle(detalle) {
  if (!Array.isArray(detalle) || detalle.length !== 8) makeError('El chequeo debe contener exactamente 8 puntos', 400);
  const puntos = new Set();
  const detNorm = detalle.map((d) => ({
    punto: Number(d?.punto),
    puntaje: Number(d?.puntaje),
    comentario: d?.comentario ? String(d.comentario) : undefined,
  }));

  for (const d of detNorm) {
    if (!Number.isInteger(d.punto) || d.punto < 1 || d.punto > 8) makeError('Punto fuera de rango (1..8)', 400);
    if (puntos.has(d.punto)) makeError('Puntos duplicados', 400);
    puntos.add(d.punto);
    if (!Number.isFinite(d.puntaje) || d.puntaje < 1 || d.puntaje > 10) makeError('Puntaje fuera de rango (1..10)', 400);
  }

  const total = detNorm.reduce((acc, d) => acc + d.puntaje, 0);
  const allAbove5 = detNorm.every((d) => d.puntaje >= 5);
  const estadoChequeo = total >= 40 && allAbove5 ? 'SEGURO' : 'RECHAZADO';

  return { detalle: detNorm, total, estadoChequeo };
}

export async function crearChequeo(reqBody, inspectorId) {
  const { turnoId, detalle, observaciones } = reqBody || {};

  try {
    if (!isValidObjectId(inspectorId)) makeError('InspectorId invalido', 400);
    if (!isValidObjectId(turnoId)) makeError('turnoId invalido', 400);
    if (!observaciones) makeError('Observaciones es requerido', 400);

    const turno = await Turno.findById(turnoId).lean();
    if (!turno) makeError('Turno no encontrado', 404);
    if (turno.estadoTurno !== 'CONFIRMADO') makeError('El turno debe estar CONFIRMADO', 409);

    const yaExiste = await Chequeo.findOne({ turnoId }).lean();
    if (yaExiste) makeError('El turno ya posee un chequeo', 409);

    const { detalle: detNorm, total, estadoChequeo } = validarDetalle(detalle);

    const nuevo = await Chequeo.create({
      detalle: detNorm,
      estadoChequeo,
      observaciones: String(observaciones).trim(),
      total,
      turnoId,
      inspectorId,
    });

    await Turno.findByIdAndUpdate(turnoId, { estadoTurno: 'COMPLETADO' });

    return {
      id: String(nuevo._id),
      turnoId: String(nuevo.turnoId),
      inspectorId: String(nuevo.inspectorId),
      fechaTurno: parse_date_toDDMMYY(turno.fechaHora),
      total: nuevo.total,
      estadoChequeo: nuevo.estadoChequeo,
      observaciones: nuevo.observaciones,
      detalle: detNorm,
    };
  } catch (err) {
    throw err;
  }
}

export async function getChequeoByTurnoId(turnoId) {
  try {
    if (!isValidObjectId(turnoId)) makeError('turnoId invalido', 400);
    const ch = await Chequeo.findOne({ turnoId }).lean();
    if (!ch) makeError('Chequeo no encontrado', 404);
    return {
      id: String(ch._id),
      turnoId: String(ch.turnoId),
      inspectorId: String(ch.inspectorId),
      total: ch.total,
      estadoChequeo: ch.estadoChequeo,
      observaciones: ch.observaciones,
      detalle: ch.detalle,
    };
  } catch (err) {
    throw err;
  }
}

