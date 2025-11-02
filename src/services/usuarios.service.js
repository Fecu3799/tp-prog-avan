import Usuario from '../models/usuarios.js';
import { makeError } from '../utils/makeError.js';

export async function createPropietario(reqBody) {

    try {
        const { nombre, apellido, email, telefono } = reqBody || {};

        // Validaciones
        let msg = '';

        if(!nombre) msg = 'Nombre es obligatorio';
        else if(!apellido) msg = 'Apellido es obligatorio';
        else if(!email) msg = 'Email es obligatorio';
        else if(!telefono) msg = 'Teléfono es obligatorio';

        if(msg) {
            makeError(msg, 400);
        }

        const dataUser = {
            nombre: String(nombre).trim(),
            apellido: String(apellido).trim(),
            email: String(email).trim().toLowerCase(),
            telefono: String(telefono).replace(/\D+/g, ''),
            rol: 'PROPIETARIO'
        }

        const exists = await Usuario.findOne({
            $and: [{email: email}, {telefono: telefono}]
        }).lean();

        if(exists) {
            // Si pertenece a un propietario
            if(exists.rol === 'PROPIETARIO') {
                return String(exists._id);
            }

            makeError('El email/telefono ingresado pertenece a un INSPECTOR', 409)
        }

        const newPropietario = await Usuario.create(dataUser);

        return String(newPropietario._id);
    } catch(err) {
        throw err;
    }

}


export async function getPropietarioById(propietarioId) {

    if(typeof propietarioId !== 'string' || !mongoose.Type.ObjectId.isValid(propietarioId)) {
        makeError('PropietarioId invalido', 400);
    }

    const user = await Usuario.findById(propietarioId).lean();
    if(!user) makeError('Usuario no encontrado', 404);
    if(user.rol !== 'Propietario') makeError('El usuario no es propietario', 403);

    return {
        id: String(user._id),
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        telefono: user.telefono,
        rol: user.rol
    }
}


export async function getAllProp() {
    const prop = await Usuario.find({}).lean();
        if(!prop || prop.length === 0) return [];
    
        return prop.map(p => ({
            id: String(p._id),
            nombre: p.nombre,
            apellido: p.apellido,
            email: p.email,
            telefono: p.telefono,
            rol: p.rol
        }));
}