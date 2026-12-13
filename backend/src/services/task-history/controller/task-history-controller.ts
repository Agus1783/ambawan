import type { NextFunction, Request, Response } from 'express';
import { TaskHistoryService } from '../service/task-history-service.js';
import { AuthenticationError } from '../../../exceptions/index.js';
import { paramValue } from '../../../middlewares/authorize.js';
import { successResponse } from '../../../utils/response.js';

/** Controller history task (spec v2 §15). */
export const TaskHistoryController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = paramValue(req, 'id');
      if (!taskId) {
        throw new AuthenticationError('Unauthorized');
      }
      const history = await TaskHistoryService.listTaskHistory(taskId);
      successResponse(res, 'History task berhasil diambil', history);
    } catch (error) {
      next(error);
    }
  },
};
