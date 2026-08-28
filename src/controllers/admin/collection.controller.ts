import type { Request } from "express";

import { AppError, asyncHandler } from "../../middleware/errorHandler";
import {
  collectionRegistry,
  pickFields,
  serialize,
  type CollectionConfig,
  type CollectionKey,
} from "../../models";
import { isCollectionKey, readCollection } from "../../services/content.service";
import { triggerRevalidate } from "../../services/revalidate.service";

/**
 * One CRUD surface shared by all five ordered collections. The `:collection`
 * param is resolved against the registry, so only known keys are reachable and
 * only whitelisted fields are ever written.
 */
function resolveCollection(req: Request): CollectionConfig & { key: CollectionKey } {
  const key = String(req.params.collection);
  if (!isCollectionKey(key)) {
    throw new AppError(404, `Unknown collection "${key}".`);
  }
  return { key, ...collectionRegistry[key] };
}

export const listItems = asyncHandler(async (req, res) => {
  const { key } = resolveCollection(req);
  res.json(await readCollection(key));
});

export const createItem = asyncHandler(async (req, res) => {
  const { model, fields } = resolveCollection(req);

  // New items land at the end of the list.
  const order = await model.countDocuments();
  const created = await model.create({ ...pickFields(req.body, fields), order });

  triggerRevalidate();
  res.status(201).json(serialize(created.toObject(), fields));
});

export const updateItem = asyncHandler(async (req, res) => {
  const { model, fields, label } = resolveCollection(req);

  const updated = await model
    .findByIdAndUpdate(req.params.id, { $set: pickFields(req.body, fields) }, {
      new: true,
      runValidators: true,
    })
    .lean();

  if (!updated) {
    throw new AppError(404, `${label} not found.`);
  }

  triggerRevalidate();
  res.json(serialize(updated as Record<string, unknown>, fields));
});

export const deleteItem = asyncHandler(async (req, res) => {
  const { model, label } = resolveCollection(req);

  const deleted = await model.findByIdAndDelete(req.params.id).lean();
  if (!deleted) {
    throw new AppError(404, `${label} not found.`);
  }

  triggerRevalidate();
  res.json({ message: `${label} removed.`, id: String(req.params.id) });
});

/** PUT /api/admin/:collection/reorder with `{ ids: [...] }` in display order. */
export const reorderItems = asyncHandler(async (req, res) => {
  const { key, model } = resolveCollection(req);

  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
    throw new AppError(400, "Provide `ids` as an array of item ids in the desired order.");
  }

  await model.bulkWrite(
    ids.map((id: string, order: number) => ({
      updateOne: { filter: { _id: id }, update: { $set: { order } } },
    })) as never,
    { ordered: false },
  );

  triggerRevalidate();
  res.json(await readCollection(key));
});
