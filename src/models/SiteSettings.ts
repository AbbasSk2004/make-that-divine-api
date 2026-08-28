import { Schema, model, type Document } from "mongoose";

/**
 * Singleton document holding every piece of non-repeating site content:
 * the hero block, the about/mission block, and global settings.
 *
 * Always addressed through `SINGLETON_KEY` so there can only ever be one.
 * Fields default to empty strings — the database is the source of truth, and
 * the admin dashboard is the only thing that fills them in.
 */
export const SINGLETON_KEY = "site";

export interface HeroContent {
  eyebrow: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
}

export interface AboutContent {
  title: string;
  story: string;
  mission: string;
  image: string;
  imageAlt: string;
  signature: string;
}

export interface GlobalSettings {
  bookingUrl: string;
}

export interface SiteSettingsDocument extends Document {
  key: string;
  hero: HeroContent;
  about: AboutContent;
  settings: GlobalSettings;
  createdAt: Date;
  updatedAt: Date;
}

const heroSchema = new Schema<HeroContent>(
  {
    eyebrow: { type: String, default: "", trim: true, maxlength: 160 },
    headline: { type: String, default: "", trim: true, maxlength: 300 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    ctaText: { type: String, default: "", trim: true, maxlength: 160 },
    ctaUrl: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const aboutSchema = new Schema<AboutContent>(
  {
    title: { type: String, default: "", trim: true, maxlength: 300 },
    story: { type: String, default: "", trim: true, maxlength: 5000 },
    mission: { type: String, default: "", trim: true, maxlength: 5000 },
    image: { type: String, default: "", trim: true },
    imageAlt: { type: String, default: "", trim: true, maxlength: 300 },
    signature: { type: String, default: "", trim: true, maxlength: 160 },
  },
  { _id: false },
);

const globalSettingsSchema = new Schema<GlobalSettings>(
  {
    bookingUrl: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const siteSettingsSchema = new Schema<SiteSettingsDocument>(
  {
    key: { type: String, required: true, unique: true, default: SINGLETON_KEY },
    hero: { type: heroSchema, default: () => ({}) },
    about: { type: aboutSchema, default: () => ({}) },
    settings: { type: globalSettingsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const HERO_FIELDS = ["eyebrow", "headline", "description", "ctaText", "ctaUrl"] as const;
export const ABOUT_FIELDS = ["title", "story", "mission", "image", "imageAlt", "signature"] as const;
export const SETTINGS_FIELDS = ["bookingUrl"] as const;

export const SiteSettings = model<SiteSettingsDocument>("SiteSettings", siteSettingsSchema);
