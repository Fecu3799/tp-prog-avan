import mongoose from 'mongoose';
import Vehiculo from '../models/vehiculos.js';
import Usuario from '../models/usuarios.js';
import { makeError } from '../utils/makeError.js';

function validateMatricula(v) {
    return String(v || '').trim().toUpperCase().replace(/\s+/g, '');
}

export async function createVehiculo(reqBody) {

    try {
        const { matricula, marca, modelo, anio, propietarioId } = reqBody || {};

        // Validaciones
        let msg = '';

        const mat = validateMatricula(matricula);
        if(!mat) msg = 'Matricula obligatoria';
        if(!marca) msg = 'Marca obligatoria';
        if(!modelo) msg = 'Modelo es obligatorio';
        if(!anio) msg = 'El año es obligatorio';
        if(!propietarioId) msg = 'Id del propietario es obligatorio';

        if(msg) {
            makeError(msg, 400);
        }

        const userExists = await Usuario.findById(propietarioId).lean();
        if(!userExists) makeError('Id de propietario incorrecto o inexistente', 400);
        if(userExists.rol === 'INSPECTOR') makeError('El id pertenece a un INSPECTOR', 409);

        const dupMatricula = await Vehiculo.findOne({matricula: mat}).lean();
        if(dupMatricula) makeError('Ya existe un vehiculo con esa matricula', 409);

        const dataVehiculo = {
            matricula: mat,
            marca: String(marca).trim(),
            modelo: String(modelo).trim(),
            anio: Number(anio),
            propietarioId: propietarioId
        }

        const newVehiculo = await Vehiculo.create(dataVehiculo);

        return String(newVehiculo._id);

    } catch(err) {
        throw err;
    }
}


export async function getVehiculoById(vehiculoId) {

    if(typeof vehiculoId !== 'string' || !mongoose.Types.ObjectId.isValid(vehiculoId)) {
        makeError('VehiculoId inválido', 400);
    }

    const veh = await Vehiculo.findById(vehiculoId).lean();
    if(!veh) makeError('Vehiculo no encontrado', 404);
    
    return {
        id: String(veh._id),
        matricula: veh.matricula,
        marca: veh.marca,
        modelo: veh.modelo,
        anio: veh.anio,
        propietarioId: veh.propietarioId
    }
}


export async function getVehiculoByMatricula(matricula) {

    const mat = validateMatricula(matricula);
    if(!mat) {
        makeError('Matricula inválida', 400);
    }

    const veh = await Vehiculo.findOne({matricula: mat}).lean();
    if(!veh) makeError('Vehiculo no encontrado', 404);
    
    return {
        id: String(veh._id),
        matricula: veh.matricula,
        marca: veh.marca,
        modelo: veh.modelo,
        anio: veh.anio,
        propietarioId: veh.propietarioId
    }
}


