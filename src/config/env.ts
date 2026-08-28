import "dotenv/config";

type SameSite = "lax" | "strict" | "none";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Every variable from .env.example must be set — in backend/.env for local development, or in the hosting environment (Render) for production.`,
    );
  }
  return value;
}

/** Genuinely optional integrations only; never a required deployment value. */
function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function requireNumberEnv(name: string): number {
  const raw = requireEnv(name);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Environment variable "${name}" must be a number, received "${raw}".`);
  }
  return parsed;
}

function requireBooleanEnv(name: string): boolean {
  const raw = requireEnv(name).toLowerCase();
  if (raw !== "true" && raw !== "false") {
    throw new Error(`Environment variable "${name}" must be "true" or "false", received "${raw}".`);
  }
  return raw === "true";
}

function requireSameSiteEnv(name: string): SameSite {
  const raw = requireEnv(name).toLowerCase();
  if (raw !== "lax" && raw !== "strict" && raw !== "none") {
    throw new Error(`Environment variable "${name}" must be one of lax|strict|none, received "${raw}".`);
  }
  return raw;
}

function requireListEnv(name: string): string[] {
  const entries = requireEnv(name)
    .split(",")
    .map((entry) => entry.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (entries.length === 0) {
    throw new Error(`Environment variable "${name}" must contain at least one origin.`);
  }
  return entries;
}

const nodeEnv = requireEnv("NODE_ENV");
const isProduction = nodeEnv === "production";
const cookieSameSite = requireSameSiteEnv("COOKIE_SAMESITE");
const cookieSecure = requireBooleanEnv("COOKIE_SECURE");

// A SameSite=None cookie is silently dropped by every modern browser unless it
// is also Secure, which would lock the admin out with no visible error.
if (cookieSameSite === "none" && !cookieSecure) {
  throw new Error('COOKIE_SAMESITE="none" requires COOKIE_SECURE=true.');
}

// Cloudinary is all-or-nothing: uploads are disabled when every variable is
// blank, and a partial configuration would otherwise fail at request time
// instead of at boot — so the group is validated up front.
const cloudinary = {
  cloudName: optionalEnv("CLOUDINARY_CLOUD_NAME"),
  apiKey: optionalEnv("CLOUDINARY_API_KEY"),
  apiSecret: optionalEnv("CLOUDINARY_API_SECRET"),
  folder: optionalEnv("CLOUDINARY_FOLDER"),
};
const cloudinarySetCount = Object.values(cloudinary).filter(Boolean).length;
if (cloudinarySetCount > 0 && cloudinarySetCount < 4) {
  throw new Error(
    "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET and CLOUDINARY_FOLDER must be set together — or all left blank to disable image uploads.",
  );
}

export const env = {
  nodeEnv,
  isProduction,
  port: requireNumberEnv("PORT"),

  mongoUri: requireEnv("MONGO_URI"),

  jwtSecret: requireEnv("JWT_SECRET"),
  jwtExpiresInSeconds: requireNumberEnv("JWT_EXPIRES_IN_SECONDS"),

  cookieName: requireEnv("COOKIE_NAME"),
  cookieDomain: optionalEnv("COOKIE_DOMAIN"),
  cookieSameSite,
  cookieSecure,

  corsOrigins: requireListEnv("ALLOWED_ORIGINS"),
  frontendUrl: requireEnv("FRONTEND_URL").replace(/\/$/, ""),
  revalidateSecret: requireEnv("REVALIDATION_SECRET"),

  cloudinary,
} as const;

export const isCloudinaryConfigured = cloudinarySetCount === 4;
