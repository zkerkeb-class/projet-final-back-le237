import { Router } from "express";
import { register, login, getProfile, updateWallet } from "../controllers/auth.controller.js";
import auth from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/profile", auth, getProfile);
router.put("/wallet", auth, updateWallet);

export default router;
