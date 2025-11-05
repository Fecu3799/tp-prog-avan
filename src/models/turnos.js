import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const turnoSchema = new Schema(
    {
        fechaHora: {
            type: Date,
            required: true,
        },
        estadoTurno: {
            type: String,
            required: true,
            enum: ['SOLICITADO', 'CONFIRMADO', 'RECHAZADO', 'CANCELADO', 'COMPLETADO']
        },
        vehiculoId: {
            type: Schema.Types.ObjectId,
            ref: 'Vehiculo',
            required: true
        }
    }, { timestamps: true }
);

export default model('Turno', turnoSchema);
