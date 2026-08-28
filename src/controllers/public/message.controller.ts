import { AppError, asyncHandler } from "../../middleware/errorHandler";
import { Message } from "../../models/Message";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readField(source: unknown, key: string, max: number): string {
  const raw = (source as Record<string, unknown> | null)?.[key];
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, max);
}

/**
 * POST /api/public/messages
 *
 * The only public write in the API. Validated here rather than leaning on the
 * schema alone so the visitor gets one clear, field-specific message.
 *
 * Responds with an acknowledgement only — never the stored document — so the
 * endpoint can't be used to read anything back.
 */
export const createMessage = asyncHandler(async (req, res) => {
  const name = readField(req.body, "name", 160);
  const email = readField(req.body, "email", 320).toLowerCase();
  const message = readField(req.body, "message", 5000);

  if (!name) throw new AppError(400, "Please enter your name.");
  if (!email) throw new AppError(400, "Please enter your email address.");
  if (!EMAIL.test(email)) throw new AppError(400, "Please enter a valid email address.");
  if (!message) throw new AppError(400, "Please tell us about your podcast.");
  if (message.length < 10) {
    throw new AppError(400, "Please add a little more detail to your message.");
  }

  await Message.create({ name, email, message });

  res.status(201).json({ message: "Thanks — your message is on its way." });
});
