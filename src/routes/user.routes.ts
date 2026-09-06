import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  deleteMyAccount,
  getMyProfile,
  updateMyPassword,
  updateMyProfile,
} from "../controllers/user.controller.js";

const router = Router();
router.use(requireAuth);

router.get("/", getMyProfile);
router.patch("/", updateMyProfile);
router.patch("/password", updateMyPassword);
router.delete("/", deleteMyAccount);

export default router;
