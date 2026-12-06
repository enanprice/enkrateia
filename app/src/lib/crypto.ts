import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Answer encryption at rest: AES-256-GCM.
 *
 * Stored format: [version:1][iv:12][tag:16][ciphertext]
 * The answer's id is bound in as additional authenticated data, so an
 * encrypted answer can't be copied onto another row and still decrypt.
 *
 * Key: ANSWER_ENCRYPTION_KEY = "v1:<base64 of 32 bytes>".
 * The version prefix leaves room to rotate keys later.
 */

const VERSION = 1;
const IV_BYTES = 12;
const TAG_BYTES = 16;

function loadKey(): Buffer {
  const raw = process.env.ANSWER_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error("ANSWER_ENCRYPTION_KEY is not set. Run `npm run setup` to create one in .env.local.");
  }
  const [version, b64] = raw.split(":");
  const key = Buffer.from(b64 ?? "", "base64");
  if (version !== "v1" || key.length !== 32) {
    throw new Error('ANSWER_ENCRYPTION_KEY must look like "v1:<base64 of 32 bytes>".');
  }
  return key;
}

export function encryptText(plain: string, boundId: string): Buffer {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", loadKey(), iv);
  cipher.setAAD(Buffer.from(boundId, "utf8"));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), body]);
}

export function decryptText(blob: Buffer, boundId: string): string {
  if (blob[0] !== VERSION) throw new Error(`Unknown answer encryption version ${blob[0]}`);
  const iv = blob.subarray(1, 1 + IV_BYTES);
  const tag = blob.subarray(1 + IV_BYTES, 1 + IV_BYTES + TAG_BYTES);
  const body = blob.subarray(1 + IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", loadKey(), iv);
  decipher.setAAD(Buffer.from(boundId, "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
