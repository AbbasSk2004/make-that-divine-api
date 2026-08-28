import { Schema, model, type Document } from "mongoose";

export interface TestimonialDocument extends Document {
  quote: string;
  clientName: string;
  company: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const testimonialSchema = new Schema<TestimonialDocument>(
  {
    quote: { type: String, required: true, trim: true, maxlength: 2000 },
    clientName: { type: String, required: true, trim: true, maxlength: 160 },
    company: { type: String, default: "", trim: true, maxlength: 160 },
    order: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export const TESTIMONIAL_FIELDS = ["quote", "clientName", "company"] as const;

export const Testimonial = model<TestimonialDocument>("Testimonial", testimonialSchema);
