// TODO: to be implemented by Abdulrahman – FR-SV3 Schedule and manage tasks
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createTaskRules, idRules, listTasksRules, updateTaskRules } from "../validators/tasks.validators.js";
import { listTasks, createTask, updateTask, cancelTask } from "../controllers/tasks.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), listTasksRules, validate, listTasks);
router.post("/", requireRole("supervisor", "admin"), createTaskRules, validate, createTask);
router.patch("/:id", requireRole("supervisor", "admin"), updateTaskRules, validate, updateTask);
router.delete("/:id", requireRole("supervisor", "admin"), idRules, validate, cancelTask);

export default router;
