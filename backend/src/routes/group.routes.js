import { Router } from "express";
import {
  createGroup,
  getGroups,
  getAllGroups,
  getGroupById,
  joinGroup,
  startGroup,
} from "../controllers/group.controller.js";
import auth from "../middleware/auth.js";

const router = Router();

router.post("/", auth, createGroup);
router.get("/", auth, getGroups);
router.get("/all", auth, getAllGroups);
router.get("/:id", auth, getGroupById);
router.post("/:id/join", auth, joinGroup);
router.post("/:id/start", auth, startGroup);

export default router;
