import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { logger } from '@shared/utils/logger';

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body);
    
    if (error) {
      logger.warn('Validation error:', error.details);
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => detail.message),
      });
    }
    
    req.body = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query);
    
    if (error) {
      logger.warn('Query validation error:', error.details);
      return res.status(400).json({
        error: 'Query validation failed',
        details: error.details.map(detail => detail.message),
      });
    }
    
    req.query = value;
    next();
  };
};