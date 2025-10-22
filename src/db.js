import mongoose from 'mongoose';

export async function connectDB(uri) {
    if(!uri) throw new Error('MongoDB URI is not defined');
    await mongoose.connect(uri, { dbName: 'app-turnos' });
    console.log('Connected to MongoDB');
}

