import { AppError, asyncHandler } from "../../middleware/errorHandler";
import { isCollectionKey, readCollection, readSiteContent } from "../../services/content.service";

/** The whole public payload in one request — what the ISR page fetches. */
export const getSiteContent = asyncHandler(async (_req, res) => {
  res.json(await readSiteContent());
});

/** A single ordered collection, e.g. GET /api/public/portfolio */
export const getCollection = asyncHandler(async (req, res) => {
  const key = String(req.params.collection);
  if (!isCollectionKey(key)) {
    throw new AppError(404, `Unknown collection "${key}".`);
  }
  res.json(await readCollection(key));
});
