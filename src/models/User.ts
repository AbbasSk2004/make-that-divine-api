import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

import { Schema, model, type Document } from "mongoose";

/**
 * Passwords are hashed with Node's built-in scrypt (memory-hard, no native
 * dependency to compile). Stored format:
 *   scrypt$<N>$<r>$<p>$<salt-base64>$<key-base64>
 */
const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
  cost: { N: number; r: number; p: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, keyLength, { ...cost }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64"),
    key.toString("base64"),
  ].join("$");
}

async function verifyPassword(candidate: string, stored: string): Promise<boolean> {
  const [scheme, rawN, rawR, rawP, rawSalt, rawKey] = stored.split("$");
  if (scheme !== "scrypt" || !rawN || !rawR || !rawP || !rawSalt || !rawKey) return false;

  const cost = { N: Number(rawN), r: Number(rawR), p: Number(rawP) };
  if (!Number.isFinite(cost.N) || !Number.isFinite(cost.r) || !Number.isFinite(cost.p)) return false;

  const salt = Buffer.from(rawSalt, "base64");
  const expected = Buffer.from(rawKey, "base64");
  const actual = await deriveKey(candidate, salt, expected.length, cost);

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export interface UserDocument extends Document {
  name: string;
  role: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true, default: "Admin workspace" },
    role: { type: String, required: true, trim: true, default: "Content editor" },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "A valid email address is required."],
    },
    // Never returned by a plain query — read it explicitly with .select("+password").
    password: { type: String, required: true, select: false, minlength: 8 },
  },
  { timestamps: true },
);

userSchema.pre("save", async function hashOnChange(next) {
  if (!this.isModified("password")) return next();
  this.password = await hashPassword(this.password);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate: string): Promise<boolean> {
  if (!this.password) return Promise.resolve(false);
  return verifyPassword(candidate, this.password);
};

export const User = model<UserDocument>("User", userSchema);
