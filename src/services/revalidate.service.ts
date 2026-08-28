import { env } from "../config/env";

/** Cache tag the Next.js frontend attaches to every public content fetch. */
export const PUBLIC_DATA_TAG = "public-data";

/**
 * Ping the frontend's `/api/revalidate` route so ISR-cached HTML picks up the
 * change immediately instead of waiting out the 1-hour window.
 *
 * Deliberately fire-and-forget: the mutation already succeeded, so a frontend
 * that is redeploying or unreachable must never turn a successful save into a
 * failed request.
 */
export function triggerRevalidate(tags: string[] = [PUBLIC_DATA_TAG]): void {
  const url = `${env.frontendUrl}/api/revalidate`;

  void fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-revalidate-secret": env.revalidateSecret,
    },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout(5_000),
  })
    .then(async (response) => {
      if (response.ok) {
        console.log(`[revalidate] invalidated ${tags.join(", ")}`);
        return;
      }
      const detail = await response.text().catch(() => "");
      console.warn(`[revalidate] ${url} responded ${response.status} ${detail}`.trim());
    })
    .catch((error: unknown) => {
      console.warn(
        `[revalidate] request to ${url} failed:`,
        error instanceof Error ? error.message : error,
      );
    });
}
