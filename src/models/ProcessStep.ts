import { Schema, model, type Document } from "mongoose";

export interface ProcessStepDocument extends Document {
  title: string;
  description: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const processStepSchema = new Schema<ProcessStepDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    // Step numbers on the public site are derived from this order, never stored.
    order: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export const PROCESS_STEP_FIELDS = ["title", "description"] as const;

export const ProcessStep = model<ProcessStepDocument>("ProcessStep", processStepSchema);
