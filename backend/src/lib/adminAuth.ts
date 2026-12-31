import "dotenv/config";

import {
  createHmac,
  randomBytes,
  scrypt as nodeScrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { RequestHandler } from "express";
import { prisma } from "./prisma.js";

const scrypt = promisify(nodeScrypt);

export const ADMIN_SESSION_COOKIE = "tailyro_admin_session";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const PASSWORD_KEY_LENGTH = 64;

type AdminSessionPayload = {
  sub: string;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be set to a random value of at least 32 characters."
    );
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export async function hashAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(
    password,
    salt,
    PASSWORD_KEY_LENGTH
  )) as Buffer;

  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyAdminPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [algorithm, salt, storedKeyHex] = storedHash.split("$");

  if (
    algorithm !== "scrypt" ||
    !salt ||
    !storedKeyHex ||
    !/^[a-f0-9]{128}$/i.test(storedKeyHex)
  ) {
    return false;
  }

  const derivedKey = (await scrypt(
    password,
    salt,
    PASSWORD_KEY_LENGTH
  )) as Buffer;

  const storedKey = Buffer.from(storedKeyHex, "hex");

  return (
    storedKey.length === derivedKey.length &&
    timingSafeEqual(storedKey, derivedKey)
  );
}

export function createAdminSessionToken(adminId: string): string {
  const payload: AdminSessionPayload = {
    sub: adminId,
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url"
  );

  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function verifyAdminSessionToken(
  token: string
): AdminSessionPayload | null {
  const [encodedPayload, suppliedSignature] = token.split(".");

  if (!encodedPayload || !suppliedSignature) {
    return null;
  }

  let expectedSignature: string;

  try {
    expectedSignature = sign(encodedPayload);
  } catch {
    return null;
  }

  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);

  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<AdminSessionPayload>;

    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function createAdminSessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return [
    `${ADMIN_SESSION_COOKIE}=${token}`,
    "Path=/api/admin",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_DURATION_SECONDS}`,
    secure,
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearAdminSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return [
    `${ADMIN_SESSION_COOKIE}=`,
    "Path=/api/admin",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
    secure,
  ]
    .filter(Boolean)
    .join("; ");
}

function readCookie(requestCookie: string | undefined, name: string) {
  if (!requestCookie) {
    return null;
  }

  const cookie = requestCookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie ? cookie.slice(name.length + 1) : null;
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    const token = readCookie(
      req.headers.cookie,
      ADMIN_SESSION_COOKIE
    );

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Administrator authentication is required.",
      });
      return;
    }

    const payload = verifyAdminSessionToken(token);

    if (!payload) {
      res.status(401).json({
        success: false,
        message: "Your administrator session has expired. Please sign in again.",
      });
      return;
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });

    if (!admin || !admin.isActive) {
      res.status(401).json({
        success: false,
        message: "This administrator account is unavailable.",
      });
      return;
    }

    res.locals.adminUser = {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};
