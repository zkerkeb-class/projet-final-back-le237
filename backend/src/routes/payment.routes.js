import { Router } from "express";
import { contribute, verifyTx, getMyContributions } from "../controllers/payment.controller.js";
import auth from "../middleware/auth.js";

const router = Router();

router.post("/contribute", auth, contribute);
router.post("/verify", auth, verifyTx);
router.get("/mine", auth, getMyContributions);

export default router;
