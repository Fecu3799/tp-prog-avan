import Usuario from '../models/usuarios.js';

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
            const err = new Error(msg);
            err.status = 400;
            throw err;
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

            const err = new Error('El email/telefono ingresado pertenece a un INSPECTOR');
            err.status = 409;
            throw(err);
        }

        const newPropietario = await Usuario.create(dataUser);

        return String(newPropietario._id);
    } catch(err) {
        throw err;
    }

}