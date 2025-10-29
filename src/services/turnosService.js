import mongoose from 'mongoose';
import Turno from '../models/turnos.js';
import Vehiculo from '../models/vehiculos.js';
import { createPropietario } from './usuarios.service.js';
import { createVehiculo } from './vehiculos.service.js';

// helpers
const isValidObjectId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v);
const normMatricula = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');
const parseFechaHora = (v) => new Date(v);

export async function reservarTurno(reqBody) {
    

    try {

        
        // validate
        

    } catch(err) {
        throw err;
    }

}