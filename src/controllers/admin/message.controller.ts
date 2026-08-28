import { AppError, asyncHandler } from "../../middleware/errorHandler";
import { Message, type MessageDocument } from "../../models/Message";

function serializeMessage(doc: MessageDocument | Record<string, unknown>) {
  const source = doc as Record<string, unknown>;
  return {
    id: String(source._id),
    name: source.name,
    email: source.email,
    message: source.message,
    isRead: Boolean(source.isRead),
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
}

/** GET /api/admin/messages — newest first. */
export const listMessages = asyncHandler(async (_req, res) => {
  const messages = await Message.find().sort({ createdAt: -1 }).lean();
  res.json(messages.map(serializeMessage));
});

/**
 * PATCH /api/admin/messages/:id
 * Body: `{ isRead?: boolean }` — omitted means mark as read.
 */
export const setMessageReadState = asyncHandler(async (req, res) => {
  const raw = (req.body ?? {}) as { isRead?: unknown };
  const isRead = typeof raw.isRead === "boolean" ? raw.isRead : true;

  const updated = await Message.findByIdAndUpdate(
    req.params.id,
    { $set: { isRead } },
    { new: true, runValidators: true },
  ).lean();

  if (!updated) throw new AppError(404, "Message not found.");

  res.json(serializeMessage(updated));
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const deleted = await Message.findByIdAndDelete(req.params.id).lean();
  if (!deleted) throw new AppError(404, "Message not found.");

  res.json({ message: "Message deleted.", id: String(req.params.id) });
});
