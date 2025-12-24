import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from '../routes/auth.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());

app.get('/', (req, res) => res.send('Hello, World !!'));

app.use('/api/auth', authRoutes);

async function start() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/curd-app';
  await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch(err => {
  console.error('Failed to start server', err);
});