import { Schema, model, type Document } from "mongoose";

export interface MessageDocument extends Document {
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<MessageDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "A valid email address is required."],
    },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

// The inbox always lists newest first.
messageSchema.index({ createdAt: -1 });

export const MESSAGE_FIELDS = ["name", "email", "message", "isRead"] as const;

export const Message = model<MessageDocument>("Message", messageSchema);
