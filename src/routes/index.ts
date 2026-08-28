import { Router } from "express";

import adminRoutes from "./admin";
import publicRoutes from "./public";

const router = Router();

router.use("/public", publicRoutes);
router.use("/admin", adminRoutes);

export default router;
