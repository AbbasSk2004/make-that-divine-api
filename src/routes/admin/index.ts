import { Router } from "express";

import { login, logout, me, updateProfile } from "../../controllers/admin/auth.controller";
import {
  createItem,
  deleteItem,
  listItems,
  reorderItems,
  updateItem,
} from "../../controllers/admin/collection.controller";
import { getContent, putContent } from "../../controllers/admin/content.controller";
import { updateSection } from "../../controllers/admin/singleton.controller";
import { deleteImage, uploadImage } from "../../controllers/admin/upload.controller";
import { loginLimiter, uploadLimiter } from "../../middleware/rateLimit";
import { requireAuth } from "../../middleware/requireAuth";
import messageRoutes from "./message.routes";

const router = Router();

/* ── Session ──────────────────────────────────────────────────────────────── */
router.post("/auth/login", loginLimiter, login);
router.post("/auth/logout", logout);
router.get("/auth/me", requireAuth, me);
router.put("/auth/profile", requireAuth, updateProfile);

/* ── Everything below requires a valid session cookie ─────────────────────── */
router.use(requireAuth);

/* Bulk read/save — what the dashboard's "Save changes" button drives. */
router.get("/content", getContent);
router.put("/content", putContent);

/* Cloudinary */
router.post("/uploads", uploadLimiter, uploadImage);
router.delete("/uploads/:publicId", deleteImage);

/* Singleton sections: hero | about | settings */
router.put("/sections/:section", updateSection);

/* Contact-form inbox — mounted before the `:collection` routes so it wins. */
router.use("/messages", messageRoutes);

/* Ordered collections: services | process | portfolio | testimonials | faq */
router.get("/:collection", listItems);
router.post("/:collection", createItem);
router.put("/:collection/reorder", reorderItems);
router.put("/:collection/:id", updateItem);
router.delete("/:collection/:id", deleteItem);

export default router;
