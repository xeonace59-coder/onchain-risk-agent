import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';
import logger from '../utils/logger';

export const validateRequest = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        logger.warn('Validation error', { metadata: { errors: error.errors } });
        return res.status(400).json({
          status: 'error',
          error: 'Validation failed',
          details: error.errors
        });
      }
      next(error);
    }
  };
};

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled error', { metadata: { error: err.message, stack: err.stack } });
  res.status(500).json({
    status: 'error',
    error: 'Internal server error'
  });
};
