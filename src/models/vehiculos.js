import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const vehiculoSchema = new Schema(
    {
         matricula: {
            type: String,
            required: true,
            index: { unique: true }
         },
         marca: {
            type: String,
            required: true
         },
         modelo: {
            type: String,
            required: true
         },
         anio: {
            type: Number,
            required: true
         },
         propietarioId: {
            type: Schema.Types.ObjectId,
            ref: 'Usuario',
            required: true
         }
    }, { timestamps: true }
);

export default model('Vehiculo', vehiculoSchema);