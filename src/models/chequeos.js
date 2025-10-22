import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const detalleSchema = new Schema(
    {
        punto: {
            type: Number,
            required: true,
            min: 1,
            max: 8
        },
        puntaje: {
            type: Number,
            required: true,
            min: 0,
            max: 10
        },
        comentario: {
            type: String
        }
    }, { _id: false }
);

const chequeoSchema = new Schema(
    {
        detalle: {
            type: [detalleSchema],
            validate: {
                validator: (array) => Array.isArray(array) && array.length === 8,
                message: 'El chequeo debe contener exactamente 8 puntos de revisión'
            }
        },
        estadoChequeo: {
            type: String,
            required: true,
            enum: ['SEGURO', 'RECHAZADO']
        },
        observaciones: {
            type: String,
            required: true
        },
        total: {
            type: Number,
            required: true,
            min: 0,
            max: 80
        },
        turnoId: {
            type: Schema.Types.ObjectId,
            ref: 'Turno',
            required: true,
            unique: true
        },
        inspectorId: {
            type: Schema.Types.ObjectId,
            ref: 'Usuario',
            required: true
        }
    }, { timestamps: true }
);

chequeoSchema.index({ inspectorId: 1 });

export default model('Chequeo', chequeoSchema);
