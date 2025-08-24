/**
 * Production-ready Express server with comprehensive error handling
 * Fixed TypeScript module imports for ts-node-dev compatibility
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { logger } from './config/logger';
import { env } from './config/env';
import { connectDB } from './db';

// Import routes with error handling
import userRoutes from './routes/user';
import escrowRoutes from './routes/escrow-fixed';
import mapRoutes from './routes/map';
import chainRoutes from './routes/chain';
import txRoutes from './routes/tx';
import walletRoutes from './routes/wallet';

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? [env.FRONTEND_URL] 
    : ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.method !== 'GET' ? req.body : undefined
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0'
    }
  });
});

// API routes with error boundaries
const setupRoutes = () => {
  try {
    app.use('/api/users', userRoutes);
    logger.info('User routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load user routes:', error);
  }

  try {
    app.use('/api/escrow', escrowRoutes);
    logger.info('Escrow routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load escrow routes:', error);
  }

  try {
    app.use('/api/map', mapRoutes);
    logger.info('Map routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load map routes:', error);
  }

  try {
    app.use('/api/chain', chainRoutes);
    logger.info('Chain routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load chain routes:', error);
  }

  try {
    app.use('/api/tx', txRoutes);
    logger.info('Transaction routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load transaction routes:', error);
  }

  try {
    app.use('/api/wallet', walletRoutes);
    logger.info('Wallet routes loaded successfully');
  } catch (error) {
    logger.error('Failed to load wallet routes:', error);
  }
};

// Setup routes
setupRoutes();

// 404 handler
app.use('*', (req, res) => {
  logger.warn(`404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Global error handler
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method,
    body: req.body
  });

  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.status(error.statusCode || 500).json({
    success: false,
    error: isDevelopment ? error.message : 'Internal server error',
    ...(isDevelopment && { stack: error.stack })
  });
});

// Graceful shutdown handler
const gracefulShutdown = (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  server.close((err) => {
    if (err) {
      logger.error('Error during server shutdown:', err);
      process.exit(1);
    }
    
    logger.info('Server closed successfully');
    process.exit(0);
  });
  
  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Force shutdown after timeout');
    process.exit(1);
  }, 30000);
};

// Start server
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();
    logger.info('Database connected successfully');

    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT}`, {
        environment: process.env.NODE_ENV || 'development',
        port: env.PORT,
        mongoUri: env.MONGODB_URI ? 'Connected' : 'Not configured'
      });
    });

    // Setup graceful shutdown
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    return server;

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Export for testing
export { app };

// Start server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection:', {
    reason,
    promise
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});
