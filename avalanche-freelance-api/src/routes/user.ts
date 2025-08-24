import { Router } from 'express';
import { z } from 'zod';
import { User } from '../db/models';
import { logger } from '../config/logger';

const router = Router();

// Validation schemas
const createUserSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  whatsappNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, 'WhatsApp number must be in international format').optional(),
  role: z.enum(['CLIENT', 'FREELANCER', 'BOTH']).default('BOTH'),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  whatsappNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, 'WhatsApp number must be in international format').optional(),
  role: z.enum(['CLIENT', 'FREELANCER', 'BOTH']).optional(),
});

const addressParamSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
});

// POST /api/users - Create or update user
router.post('/', async (req, res) => {
  try {
    const userData = createUserSchema.parse(req.body);
    
    logger.info('Creating/updating user', { address: userData.address });

    // Check if user already exists
    let user = await User.findOne({ address: userData.address.toLowerCase() });
    
    if (user) {
      // Update existing user
      Object.assign(user, userData);
      await user.save();
      logger.info('User updated successfully', { address: userData.address });
    } else {
      // Create new user
      user = new User({
        ...userData,
        address: userData.address.toLowerCase(),
      });
      await user.save();
      logger.info('User created successfully', { address: userData.address });
    }

    return res.status(201).json({
      success: true,
      user: {
        id: user._id,
        address: user.address,
        name: user.name,
        email: user.email,
        whatsappNumber: user.whatsappNumber,
        role: user.role,
        reputation: user.reputation,
        totalEarnings: user.totalEarnings,
        totalSpent: user.totalSpent,
        completedJobs: user.completedJobs,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    logger.error('Failed to create/update user', { error });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.issues,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create/update user',
    });
  }
});

// GET /api/users/:address - Get user by address
router.get('/:address', async (req, res) => {
  try {
    const { address } = addressParamSchema.parse(req.params);
    
    const user = await User.findOne({ address: address.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    return res.json({
      success: true,
      user: {
        id: user._id,
        address: user.address,
        name: user.name,
        email: user.email,
        whatsappNumber: user.whatsappNumber,
        role: user.role,
        reputation: user.reputation,
        totalEarnings: user.totalEarnings,
        totalSpent: user.totalSpent,
        completedJobs: user.completedJobs,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    logger.error('Failed to fetch user', { error });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid address format',
        details: error.issues,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch user',
    });
  }
});

// PUT /api/users/:address - Update user
router.put('/:address', async (req, res) => {
  try {
    const { address } = addressParamSchema.parse(req.params);
    const updateData = updateUserSchema.parse(req.body);
    
    logger.info('Updating user', { address, updateData });

    const user = await User.findOneAndUpdate(
      { address: address.toLowerCase() },
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with the provided address',
      });
    }

    logger.info('User updated successfully', { address });

    return res.json({
      success: true,
      user: {
        id: user._id,
        address: user.address,
        name: user.name,
        email: user.email,
        whatsappNumber: user.whatsappNumber,
        role: user.role,
        reputation: user.reputation,
        totalEarnings: user.totalEarnings,
        totalSpent: user.totalSpent,
        completedJobs: user.completedJobs,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    logger.error('Failed to update user', { error });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.issues,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update user',
    });
  }
});

// GET /api/users/email/:email - Get user by email (for login)
router.get('/email/:email', async (req, res) => {
  try {
    const email = req.params.email;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    return res.json({
      success: true,
      user: {
        _id: user._id,
        address: user.address,
        name: user.name,
        email: user.email,
        whatsappNumber: user.whatsappNumber,
        role: user.role,
        reputation: user.reputation,
        totalEarnings: user.totalEarnings,
        totalSpent: user.totalSpent,
        completedJobs: user.completedJobs,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    logger.error('Failed to fetch user by email', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/:address/whatsapp - Get user's WhatsApp number (for chat functionality)
router.get('/:address/whatsapp', async (req, res) => {
  try {
    const { address } = addressParamSchema.parse(req.params);
    
    logger.info('Fetching user WhatsApp number', { address });

    const user = await User.findOne({ address: address.toLowerCase() }).select('whatsappNumber name');
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with the provided address',
      });
    }

    if (!user.whatsappNumber) {
      return res.status(404).json({
        error: 'WhatsApp number not available',
        message: 'User has not provided a WhatsApp number',
      });
    }

    return res.json({
      success: true,
      whatsappNumber: user.whatsappNumber,
      name: user.name || 'User',
    });
  } catch (error) {
    logger.error('Failed to fetch user WhatsApp number', { error });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid address format',
        details: error.issues,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch WhatsApp number',
    });
  }
});

// GET /api/users - Get all users (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { role, limit = '50', skip = '0' } = req.query;
    
    const query: any = {};
    if (role && ['CLIENT', 'FREELANCER', 'BOTH'].includes(role as string)) {
      query.role = role;
    }

    const users = await User.find(query)
      .select('-__v')
      .limit(parseInt(limit as string))
      .skip(parseInt(skip as string))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    return res.json({
      success: true,
      users: users.map(user => ({
        id: user._id,
        address: user.address,
        name: user.name,
        email: user.email,
        whatsappNumber: user.whatsappNumber,
        role: user.role,
        reputation: user.reputation,
        totalEarnings: user.totalEarnings,
        totalSpent: user.totalSpent,
        completedJobs: user.completedJobs,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
      pagination: {
        total,
        limit: parseInt(limit as string),
        skip: parseInt(skip as string),
        hasMore: total > parseInt(skip as string) + parseInt(limit as string),
      },
    });
  } catch (error) {
    logger.error('Failed to fetch users', { error });
    
    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch users',
    });
  }
});

export default router;
