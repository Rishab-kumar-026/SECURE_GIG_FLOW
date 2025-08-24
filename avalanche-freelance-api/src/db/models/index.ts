/**
 * Centralized model exports with error handling
 * Ensures all models are properly imported and available
 */

import mongoose from 'mongoose';
import { logger } from '../../config/logger';

// Import all models with error handling
let User: any;
let Job: any;
let Escrow: any;
let Dispute: any;

try {
  const userModule = require('./User');
  User = userModule.User || userModule.default;
  if (!User) {
    throw new Error('User model not found in User.ts');
  }
} catch (error) {
  logger.error('Failed to import User model:', error);
  throw new Error('User model import failed. Check src/db/models/User.ts');
}

try {
  const jobModule = require('./Job');
  Job = jobModule.Job || jobModule.default;
  if (!Job) {
    throw new Error('Job model not found in Job.ts');
  }
} catch (error) {
  logger.error('Failed to import Job model:', error);
  throw new Error('Job model import failed. Check src/db/models/Job.ts');
}

try {
  const escrowModule = require('./Escrow');
  Escrow = escrowModule.Escrow || escrowModule.default;
  if (!Escrow) {
    throw new Error('Escrow model not found in Escrow.ts');
  }
} catch (error) {
  logger.error('Failed to import Escrow model:', error);
  throw new Error('Escrow model import failed. Check src/db/models/Escrow.ts');
}

try {
  const disputeModule = require('./Dispute');
  Dispute = disputeModule.Dispute || disputeModule.default;
  if (!Dispute) {
    throw new Error('Dispute model not found in Dispute.ts');
  }
} catch (error) {
  logger.error('Failed to import Dispute model:', error);
  throw new Error('Dispute model import failed. Check src/db/models/Dispute.ts');
}

// Validate all models are Mongoose models
const validateModel = (model: any, name: string) => {
  if (!model || typeof model !== 'function' || !model.schema) {
    throw new Error(`${name} is not a valid Mongoose model`);
  }
};

validateModel(User, 'User');
validateModel(Job, 'Job');
validateModel(Escrow, 'Escrow');
validateModel(Dispute, 'Dispute');

logger.info('All database models loaded successfully');

// Export all models
export { User, Job, Escrow, Dispute };

// Export types if available
export type { IUser } from './User';

// Default export for convenience
export default {
  User,
  Job,
  Escrow,
  Dispute
};
