import type { Model } from "mongoose";

import { Faq, FAQ_FIELDS } from "./Faq";
import { Portfolio, PORTFOLIO_FIELDS } from "./Portfolio";
import { ProcessStep, PROCESS_STEP_FIELDS } from "./ProcessStep";
import { Service, SERVICE_FIELDS } from "./Service";
import { Testimonial, TESTIMONIAL_FIELDS } from "./Testimonial";

export * from "./Faq";
export * from "./Message";
export * from "./Portfolio";
export * from "./ProcessStep";
export * from "./Service";
export * from "./SiteSettings";
export * from "./Testimonial";
export * from "./User";

/** The five ordered, repeatable collections the admin can add/remove items from. */
export type CollectionKey = "services" | "process" | "portfolio" | "testimonials" | "faq";

export interface CollectionConfig {
  // Document types differ per collection; the generic CRUD controller only ever
  // touches `order` plus the whitelisted `fields`, so `any` is contained here.
  model: Model<any>;
  fields: readonly string[];
  label: string;
}

export const collectionRegistry: Record<CollectionKey, CollectionConfig> = {
  services: { model: Service, fields: SERVICE_FIELDS, label: "Service" },
  process: { model: ProcessStep, fields: PROCESS_STEP_FIELDS, label: "Process step" },
  portfolio: { model: Portfolio, fields: PORTFOLIO_FIELDS, label: "Portfolio project" },
  testimonials: { model: Testimonial, fields: TESTIMONIAL_FIELDS, label: "Testimonial" },
  faq: { model: Faq, fields: FAQ_FIELDS, label: "FAQ entry" },
};

export const collectionKeys = Object.keys(collectionRegistry) as CollectionKey[];

/** Copy only the whitelisted fields that are actually present on the payload. */
export function pickFields(
  source: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  const payload = (source ?? {}) as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const field of fields) {
    if (payload[field] !== undefined) picked[field] = payload[field];
  }
  return picked;
}

/**
 * Reshape a lean Mongo document for the client: `_id` becomes the string `id`
 * the frontend's `SiteContent` types expect, and nothing else leaks out.
 */
export function serialize(
  doc: Record<string, unknown>,
  fields: readonly string[],
): Record<string, unknown> {
  const item: Record<string, unknown> = { id: String(doc._id) };
  for (const field of fields) item[field] = doc[field] ?? "";
  return item;
}
