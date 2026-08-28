import { Schema, model, type Document } from "mongoose";

export interface PortfolioDocument extends Document {
  title: string;
  result: string;
  image: string;
  imageAlt: string;
  projectUrl: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const portfolioSchema = new Schema<PortfolioDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    result: { type: String, required: true, trim: true, maxlength: 300 },
    image: { type: String, required: true, trim: true },
    imageAlt: { type: String, required: true, trim: true, maxlength: 300 },
    projectUrl: { type: String, default: "", trim: true },
    order: { type: Number, required: true, default: 0, index: true },
  },
  { timestamps: true },
);

export const PORTFOLIO_FIELDS = ["title", "result", "image", "imageAlt", "projectUrl"] as const;

export const Portfolio = model<PortfolioDocument>("Portfolio", portfolioSchema);
