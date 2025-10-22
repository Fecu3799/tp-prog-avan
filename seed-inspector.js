import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import Usuario from './src/models/usuarios.js';
import { connectDB } from './src/db.js';

const main = async () => {
  
    await connectDB(process.env.MONGODB_URI);
    const passwordHash = await bcrypt.hash('secretpassword', 10);
    await Usuario.create({
        nombre: 'Bob',
        apellido: 'El Inspector',
        email: 'bob@gmail.com',
        passwordHash: passwordHash,
        telefono: '1234567890',
        rol: 'INSPECTOR'
    });

  console.log('Inspector creado');
  await mongoose.disconnect();
};
main().catch(e => { console.error(e); process.exit(1); });
