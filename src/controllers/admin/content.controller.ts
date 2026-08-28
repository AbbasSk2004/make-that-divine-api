import { asyncHandler } from "../../middleware/errorHandler";
import { readSiteContent, syncSiteContent } from "../../services/content.service";
import { triggerRevalidate } from "../../services/revalidate.service";

/** Everything the dashboard needs to hydrate its editor state. */
export const getContent = asyncHandler(async (_req, res) => {
  res.json(await readSiteContent());
});

/**
 * Bulk save — one atomic publish from the dashboard's "Save changes" button.
 * Responds with the re-read content so the client picks up real database ids
 * for anything it created locally.
 */
export const putContent = asyncHandler(async (req, res) => {
  const content = await syncSiteContent(req.body);
  triggerRevalidate();
  res.json(content);
});
