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

        const newPropietario = await Usuario.create({nombre, apellido, email, telefono});

        return newPropietario._id;
    } catch(err) {
        throw err;
    }

}