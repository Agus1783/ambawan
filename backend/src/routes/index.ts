import { Router } from 'express';
import type { Request, Response } from 'express';
import { successResponse } from '../utils/response.js';
import { authenticateToken } from '../middlewares/auth.js';
import authRoutes from '../services/authentications/routes/index.js';
import workspaceRoutes from '../services/workspaces/routes/index.js';
import industryRoutes from '../services/industries/routes/index.js';
import invitationRoutes from '../services/invitations/routes/index.js';
import divisionRoutes from '../services/divisions/routes/index.js';
import projectRoutes from '../services/projects/routes/index.js';
import taskRoutes from '../services/tasks/routes/index.js';
import userRoutes from '../services/users/routes/index.js';
import dashboardRoutes from '../services/dashboard/routes/index.js';
import { RoleController } from '../services/roles/controller/role-controller.js';

const router: Router = Router();

// Health check: GET /api/v1/health
router.get('/health', (_req: Request, res: Response): void => {
  successResponse(res, 'OK', { service: 'ambado-backend', version: '1.0.2' });
});

router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/industries', industryRoutes);
router.use('/invitations', invitationRoutes);
router.use('/divisions', divisionRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);

// Katalog izin sistem (spec §10.1).
router.get(
  '/permissions',
  authenticateToken,
  RoleController.getPermissionCatalog,
);

export default router;
