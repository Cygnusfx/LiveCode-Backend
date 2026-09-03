import { Router } from "express";
import {
  checkUsername,
  createUser,
  getUser,
  loginUser,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/register", createUser);
router.post("/login", loginUser);
router.get("/:id", requireAuth, getUser);
router.get("/check-username/:username", checkUsername);

export default router;
