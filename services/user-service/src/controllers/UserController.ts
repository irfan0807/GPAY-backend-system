import { Router } from 'express';
import { User } from '@shared/database/models/User';
import { logger } from '@shared/utils/logger';
import { authenticateToken } from '@shared/middleware/auth';

export class UserController {
  private router = Router();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get('/:id', authenticateToken, this.getUser.bind(this));
    this.router.put('/:id', authenticateToken, this.updateUser.bind(this));
    this.router.delete('/:id', authenticateToken, this.deleteUser.bind(this));
    this.router.get('/:id/verify', this.verifyUser.bind(this));
  }

  public getRouter(): Router {
    return this.router;
  }

  private async getUser(req: any, res: any) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user: user.toJSON() });
    } catch (error) {
      logger.error('Error fetching user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async updateUser(req: any, res: any) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const user = await User.findByIdAndUpdate(id, updateData, { 
        new: true,
        runValidators: true,
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      logger.info(`User updated: ${user.email}`);
      res.json({ user: user.toJSON() });
    } catch (error) {
      logger.error('Error updating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async deleteUser(req: any, res: any) {
    try {
      const { id } = req.params;
      
      const user = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      logger.info(`User deactivated: ${user.email}`);
      res.json({ message: 'User deactivated successfully' });
    } catch (error) {
      logger.error('Error deactivating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async verifyUser(req: any, res: any) {
    try {
      const { id } = req.params;
      
      const user = await User.findByIdAndUpdate(
        id, 
        { isVerified: true }, 
        { new: true }
      );
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      logger.info(`User verified: ${user.email}`);
      res.json({ message: 'User verified successfully' });
    } catch (error) {
      logger.error('Error verifying user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}