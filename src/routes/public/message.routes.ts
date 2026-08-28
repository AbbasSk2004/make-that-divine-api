import { Router } from "express";

import { createMessage } from "../../controllers/public/message.controller";
import { contactLimiter } from "../../middleware/rateLimit";

const router = Router();

// The strict per-IP limiter sits in front of the only public write in the API.
router.post("/", contactLimiter, createMessage);

export default router;
