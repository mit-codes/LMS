import 'dotenv/config';
import express  from 'express';
import cors  from 'cors';
import morgan  from 'morgan';
import compression  from 'compression';
import helmet  from 'helmet';
import mongoSanitize  from 'express-mongo-sanitize';
import hpp  from 'hpp';

import rateLimit  from 'express-rate-limit';
import mongoose  from 'mongoose';

const requiredVars = ['MONGO_URI', 'JWT_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
requiredVars.forEach(v => {
  if (!process.env[v]) throw new Error(`Missing required environment variable: ${v}`);
});

if (process.env.NODE_ENV === 'production') {
  const clientUrl = (process.env.CLIENT_URL || '').trim();
  if (!/^https:\/\//i.test(clientUrl) || /localhost|127\.0\.0\.1/i.test(clientUrl)) {
    throw new Error(
      'CLIENT_URL must be the public HTTPS origin in production (password reset links use it).'
    );
  }

  const corsOrigin = (process.env.CORS_ORIGIN || '').trim();
  if (corsOrigin && (!/^https?:\/\//i.test(corsOrigin) || /localhost|127\.0\.0\.1/i.test(corsOrigin))) {
    throw new Error('CORS_ORIGIN must be the public origin in production.');
  }
}

import connectDB  from './config/db.js';
import mainRoutes from './routes/mainRoutes.js';
import { notFound, errorHandler }  from './middleware/errorMiddleware.js';
import markOverdueInstallments  from './jobs/markOverdueInstallments.js';
import { verifyEmailTransport } from './utils/email.js';

if (process.env.NODE_ENV !== 'test') {
  connectDB();
  markOverdueInstallments();
  verifyEmailTransport();
}

const app = express();

app.set('trust proxy', 1);

const corsOrigin = process.env.CORS_ORIGIN || process.env.CLIENT_URL || '*';
app.use(cors({
  origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map(s => s.trim()),
  credentials: corsOrigin !== '*',
}));

app.use(compression());
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(mongoSanitize());
app.use(hpp({
  whitelist: ['status', 'source', 'courseInterested', 'mode', 'days', 'role'],
}));

// --- Rate Limiting (applied selectively, NOT globally) ---

const isTestEnv = process.env.NODE_ENV === 'test';

if (!isTestEnv) {
  // Auth routes: strict limit to prevent brute-force
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication attempts, please try again after 15 minutes',
      error: 'AUTH_RATE_LIMIT_EXCEEDED',
    },
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/change-password', authLimiter);
  app.use('/api/auth/reset-password', authLimiter);

  // Password reset requests: separate, tighter limit to prevent mail abuse.
  const forgotLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many reset requests, please try again after 15 minutes',
      error: 'AUTH_RATE_LIMIT_EXCEEDED',
    },
  });
  app.use('/api/auth/forgot-password', forgotLimiter);

  // Student self-service routes: moderate limit
  const studentLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again after 15 minutes',
      error: 'RATE_LIMIT_EXCEEDED',
    },
  });
  app.use('/api/students/my', studentLimiter);
  app.use('/api/attendance/student', studentLimiter);
  app.use('/api/fees/student', studentLimiter);
}

app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/api/health", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const isHealthy = dbState === 1;
  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy ? "Toptel API is running" : "Database not connected",
    version: "1.0.0",
    dbState,
    timestamp: new Date(),
  });
});

app.use('/api/v1', mainRoutes);
app.use('/api', mainRoutes);

app.use(notFound);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });

  const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

export default app;
