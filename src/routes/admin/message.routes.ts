import { Router } from "express";

import {
  deleteMessage,
  listMessages,
  setMessageReadState,
} from "../../controllers/admin/message.controller";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

// The parent admin router already gates everything below its `requireAuth`
// call. Repeating it here keeps this router safe on its own terms, so it can
// never be mounted somewhere unprotected by accident.
router.use(requireAuth);

router.get("/", listMessages);
router.patch("/:id", setMessageReadState);
router.delete("/:id", deleteMessage);

export default router;
