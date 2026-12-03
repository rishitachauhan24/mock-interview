import 'dotenv/config';

import cors from 'cors';
import express from 'express';
import connectDB from './config/db.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import geminiRoutes from './routes/geminiRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import promptRoutes from './routes/promptRoutes.js';

const app = express();
const port = process.env.PORT || 5000;
const configuredFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5174';
const allowedFrontendOrigins = new Set([configuredFrontendUrl]);

if (process.env.NODE_ENV !== 'production') {
  for (let vitePort = 5173; vitePort <= 5190; vitePort += 1) {
    allowedFrontendOrigins.add(`http://localhost:${vitePort}`);
    allowedFrontendOrigins.add(`http://127.0.0.1:${vitePort}`);
  }
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedFrontendOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin is not allowed by CORS'));
  },
}));
app.use(express.json());

app.use('/api', healthRoutes);
app.use('/api', geminiRoutes);
app.use('/api', promptRoutes);
app.use('/api/interview', interviewRoutes);

app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

app.use(errorMiddleware);

async function startServer() {
  try {
    await connectDB();
  } catch (error) {
    console.error('MongoDB connection failed. Check MONGODB_URI and database availability.');
    console.error(error.name);
    process.exitCode = 1;
    return;
  }

  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

startServer();