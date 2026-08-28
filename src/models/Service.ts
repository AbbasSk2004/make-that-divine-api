import { Schema, model, type Document } from "mongoose";

export interface ServiceDocument extends Document {
  title: string;
  description: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<ServiceDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    order: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export const SERVICE_FIELDS = ["title", "description"] as const;

export const Service = model<ServiceDocument>("Service", serviceSchema);
