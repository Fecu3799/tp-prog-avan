import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const usuarioSchema = new Schema(
    {
        nombre: {
            type: String,
            required: true,
            trim: true,
            minLength: 2
        },
        apellido: {
            type: String,
            required: true,
            trim: true,
            minLength: 2
        },
        email: {
            type: String,
            required: true,
            trim: true
        },
        passwordHash: {
            type: String,
            select: false,
            required: function() { return this.rol === 'INSPECTOR';}
        },
        telefono: {
            type: String,
            required: true,
            trim: true
        },
        rol: {
            type: String,
            enum: ['PROPIETARIO', 'INSPECTOR'],
            default: 'PROPIETARIO'
        }
    }, { timestamps: true }
); 

usuarioSchema.index(
    {email: 1}, {unique: true, partialFilterExpression: { rol: 'INSPECTOR' } }
)

export default model('Usuario', usuarioSchema);