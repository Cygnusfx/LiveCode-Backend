import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { getMyProfile, updateMyProfile } from "../controllers/user.controller.js";

const router = Router();
router.use(requireAuth);

router.get("/", getMyProfile);
router.patch("/", updateMyProfile);


export default router;
