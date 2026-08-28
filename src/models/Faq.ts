import { Schema, model, type Document } from "mongoose";

export interface FaqDocument extends Document {
  question: string;
  answer: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<FaqDocument>(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 4000 },
    order: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export const FAQ_FIELDS = ["question", "answer"] as const;

export const Faq = model<FaqDocument>("Faq", faqSchema);
