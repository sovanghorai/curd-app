import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import dealerAuthRoutes from '../routes/dealerAuthRoutes.routes.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());

app.get('/', (req, res) => res.send('Hello, World !!'));

app.use('/api/auth', dealerAuthRoutes);

async function start() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/curd-app';
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1);
  }

  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch(err => {
  console.error('Failed to start server', err);
});