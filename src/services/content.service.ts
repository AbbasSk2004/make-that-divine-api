import mongoose from "mongoose";

import { AppError } from "../middleware/errorHandler";
import {
  ABOUT_FIELDS,
  collectionKeys,
  collectionRegistry,
  HERO_FIELDS,
  pickFields,
  serialize,
  SETTINGS_FIELDS,
  SINGLETON_KEY,
  SiteSettings,
  SOCIAL_LINKS_FIELDS,
  type CollectionKey,
} from "../models";

const SINGLETON_SECTIONS = [
  ["hero", HERO_FIELDS],
  ["about", ABOUT_FIELDS],
  ["settings", SETTINGS_FIELDS],
  ["socialLinks", SOCIAL_LINKS_FIELDS],
] as const;

type SingletonSection = (typeof SINGLETON_SECTIONS)[number][0];

export const singletonSectionFields: Record<SingletonSection, readonly string[]> = {
  hero: HERO_FIELDS,
  about: ABOUT_FIELDS,
  settings: SETTINGS_FIELDS,
  socialLinks: SOCIAL_LINKS_FIELDS,
};

export function isSingletonSection(value: string): value is SingletonSection {
  return value in singletonSectionFields;
}

export function isCollectionKey(value: string): value is CollectionKey {
  return value in collectionRegistry;
}

/** Read one ordered collection, shaped for the client. */
export async function readCollection(key: CollectionKey): Promise<Record<string, unknown>[]> {
  const { model, fields } = collectionRegistry[key];
  const docs = await model.find().sort({ order: 1, createdAt: 1 }).lean();
  return docs.map((doc: Record<string, unknown>) => serialize(doc, fields));
}

/**
 * Read the singleton sections. When the document does not exist yet we return
 * the schema defaults without writing anything, so a read never mutates.
 */
export async function readSingleton(): Promise<Record<SingletonSection, Record<string, unknown>>> {
  const stored = await SiteSettings.findOne({ key: SINGLETON_KEY }).lean();
  const doc = (stored ?? new SiteSettings().toObject()) as unknown as Record<string, unknown>;

  const result = {} as Record<SingletonSection, Record<string, unknown>>;
  for (const [section, fields] of SINGLETON_SECTIONS) {
    const source = (doc[section] ?? {}) as Record<string, unknown>;
    result[section] = Object.fromEntries(fields.map((field) => [field, source[field] ?? ""]));
  }
  return result;
}

/** The complete payload the public site and the admin dashboard both consume. */
export async function readSiteContent() {
  const [singleton, services, process, portfolio, testimonials, faq] = await Promise.all([
    readSingleton(),
    readCollection("services"),
    readCollection("process"),
    readCollection("portfolio"),
    readCollection("testimonials"),
    readCollection("faq"),
  ]);

  return {
    hero: singleton.hero,
    services,
    process,
    portfolio,
    about: singleton.about,
    testimonials,
    faq,
    settings: singleton.settings,
    socialLinks: singleton.socialLinks,
  };
}

/** Apply a partial update to one singleton section. */
export async function updateSingletonSection(
  section: SingletonSection,
  payload: unknown,
): Promise<Record<string, unknown>> {
  const picked = pickFields(payload, singletonSectionFields[section]);

  if (Object.keys(picked).length > 0) {
    const $set = Object.fromEntries(
      Object.entries(picked).map(([field, value]) => [`${section}.${field}`, value]),
    );
    await SiteSettings.findOneAndUpdate(
      { key: SINGLETON_KEY },
      { $set },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  const singleton = await readSingleton();
  return singleton[section];
}

/**
 * Validate every incoming item before touching the database, so a malformed
 * payload can never half-apply. Bulk sync has PUT semantics: each item must be
 * complete.
 */
async function validateItems(
  key: CollectionKey,
  items: unknown[],
): Promise<Record<string, unknown>[]> {
  const { model, fields, label } = collectionRegistry[key];
  const prepared: Record<string, unknown>[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const data = { ...pickFields(items[index], fields), order: index };
    try {
      await new model(data).validate();
    } catch (error) {
      const detail =
        error instanceof mongoose.Error.ValidationError
          ? Object.values(error.errors)
              .map((issue) => issue.message)
              .join(" ")
          : String((error as Error)?.message ?? error);
      throw new AppError(400, `${label} #${index + 1} is invalid: ${detail}`);
    }
    prepared.push(data);
  }

  return prepared;
}

/**
 * Reconcile one collection against the incoming array:
 *   - items carrying a known `_id`  → updated in place, `order` set to index
 *   - items with a client-side id   → inserted
 *   - stored items no longer present → deleted
 */
async function syncCollection(key: CollectionKey, items: unknown[]): Promise<void> {
  const { model } = collectionRegistry[key];
  const prepared = await validateItems(key, items);

  const storedIds = new Set(
    (await model.find({}, { _id: 1 }).lean()).map((doc: { _id: unknown }) => String(doc._id)),
  );

  const keptIds = new Set<string>();
  const operations: Record<string, unknown>[] = [];

  items.forEach((raw, index) => {
    const data = prepared[index];
    const rawId = (raw as { id?: unknown })?.id;
    const id = typeof rawId === "string" ? rawId : undefined;

    if (id && storedIds.has(id)) {
      keptIds.add(id);
      operations.push({ updateOne: { filter: { _id: id }, update: { $set: data } } });
    } else {
      operations.push({ insertOne: { document: data } });
    }
  });

  const removedIds = [...storedIds].filter((id) => !keptIds.has(id));
  if (removedIds.length > 0) {
    operations.push({ deleteMany: { filter: { _id: { $in: removedIds } } } });
  }

  if (operations.length > 0) {
    await model.bulkWrite(operations as never, { ordered: false });
  }
}

/**
 * Bulk save from the dashboard's single "Save changes" boundary. Any key the
 * payload omits is left untouched. Returns the freshly read content so the
 * dashboard immediately learns the real database ids of newly created items.
 */
export async function syncSiteContent(payload: unknown) {
  const body = (payload ?? {}) as Record<string, unknown>;

  const $set: Record<string, unknown> = {};
  for (const [section, fields] of SINGLETON_SECTIONS) {
    for (const [field, value] of Object.entries(pickFields(body[section], fields))) {
      $set[`${section}.${field}`] = value;
    }
  }

  if (Object.keys($set).length > 0) {
    await SiteSettings.findOneAndUpdate(
      { key: SINGLETON_KEY },
      { $set },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  for (const key of collectionKeys) {
    const incoming = body[key];
    if (!Array.isArray(incoming)) continue;
    await syncCollection(key, incoming);
  }

  return readSiteContent();
}
