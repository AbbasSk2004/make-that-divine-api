import { Router } from "express";

import { getCollection, getSiteContent } from "../../controllers/public/content.controller";
import messageRoutes from "./message.routes";

const router = Router();

// Declared before the `:collection` param route so they are never shadowed.
router.get("/content", getSiteContent);
router.use("/messages", messageRoutes);

router.get("/:collection", getCollection);

export default router;
