import Vehiculo from '../models/vehiculos.js';
import Usuario from '../models/usuarios.js';
import { makeError } from '../utils/makeError.js';

function validateMatricula(matricula) {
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

        const exists = await Usuario.findById(propietarioId).lean();
        if(!exists) makeError('Id de propietario incorrecto o inexistente', 400);
        if(exists.rol === 'INSPECTOR') makeError('El id pertenece a un INSPECTOR', 409);

        const dataVehiculo = {
            matricula: matricula,
            marca: String(marca).trim(),
            modelo: String(moldelo).trim(),
            anio: Number(anio),
            propietarioId: propietarioId
        }

        const newVehiculo = await Vehiculo.create(dataVehiculo);

        return String(newVehiculo._id);

    } catch(err) {
        throw err;
    }

}