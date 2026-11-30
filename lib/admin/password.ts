import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await derive(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, expected] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !expected) return false;

  const expectedBuffer = Buffer.from(expected, "hex");
  if (expectedBuffer.length === 0) return false;
  const actual = (await derive(password, salt, expectedBuffer.length)) as Buffer;
  return timingSafeEqual(actual, expectedBuffer);
}
