import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';
import logger from '../utils/logger';

export const validateRequest = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error: any) {
      // Check for ZodError by name or instance
      if (error.name === 'ZodError' || error instanceof ZodError) {
        const issues = (error as ZodError).issues || (error as any).errors;
        logger.warn('Validation error', { metadata: { errors: issues } });
        return res.status(400).json({
          status: 'error',
          error: 'Validation failed',
          details: issues
        });
      }
      next(error);
    }
  };
};

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (err.name === 'ZodError' || err instanceof ZodError) {
    const issues = (err as ZodError).issues || (err as any).errors;
    return res.status(400).json({
      status: 'error',
      error: 'Validation failed',
      details: issues
    });
  }

  logger.error('Unhandled error', { metadata: { error: err.message, stack: err.stack } });
  res.status(500).json({
    status: 'error',
    error: 'Internal server error'
  });
};
