import { AppError, asyncHandler } from "../../middleware/errorHandler";
import { isSingletonSection, updateSingletonSection } from "../../services/content.service";
import { triggerRevalidate } from "../../services/revalidate.service";

/** PUT /api/admin/hero | /api/admin/about | /api/admin/settings */
export const updateSection = asyncHandler(async (req, res) => {
  const section = String(req.params.section);
  if (!isSingletonSection(section)) {
    throw new AppError(404, `Unknown content section "${section}".`);
  }

  const updated = await updateSingletonSection(section, req.body);
  triggerRevalidate();
  res.json(updated);
});
