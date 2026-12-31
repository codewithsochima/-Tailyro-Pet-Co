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

export const CUSTOMER_SESSION_COOKIE = "tailyro_customer_session";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const PASSWORD_KEY_LENGTH = 64;

type CustomerSessionPayload = {
  sub: string;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "CUSTOMER_SESSION_SECRET must be set to a random value of at least 32 characters."
    );
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export async function hashCustomerPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(
    password,
    salt,
    PASSWORD_KEY_LENGTH
  )) as Buffer;

  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyCustomerPassword(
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

export function createCustomerSessionToken(
  customerId: string
): string {
  const payload: CustomerSessionPayload = {
    sub: customerId,
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url"
  );

  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function verifyCustomerSessionToken(
  token: string
): CustomerSessionPayload | null {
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
    ) as Partial<CustomerSessionPayload>;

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

export function createCustomerSessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return [
    `${CUSTOMER_SESSION_COOKIE}=${token}`,
    "Path=/api",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_DURATION_SECONDS}`,
    secure,
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearCustomerSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return [
    `${CUSTOMER_SESSION_COOKIE}=`,
    "Path=/api",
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

async function loadCustomerFromRequest(req: Parameters<RequestHandler>[0]) {
  const token = readCookie(
    req.headers.cookie,
    CUSTOMER_SESSION_COOKIE
  );

  if (!token) {
    return null;
  }

  const payload = verifyCustomerSessionToken(token);

  if (!payload) {
    return null;
  }

  return prisma.customer.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      emailVerifiedAt: true,
    },
  });
}

export const optionalCustomer: RequestHandler = async (req, res, next) => {
  try {
    const token = readCookie(req.headers.cookie, CUSTOMER_SESSION_COOKIE);

    if (!token) {
      res.locals.customer = null;
      next();
      return;
    }

    const customer = await loadCustomerFromRequest(req);

    if (!customer) {
      res.status(401).json({
        success: false,
        message: "Your customer session is invalid or has expired. Please sign in again.",
      });
      return;
    }

    res.locals.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireCustomer: RequestHandler = async (req, res, next) => {
  try {
    const customer = await loadCustomerFromRequest(req);

    if (!customer) {
      res.status(401).json({
        success: false,
        message: "Customer sign-in is required.",
      });
      return;
    }

    res.locals.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
};
