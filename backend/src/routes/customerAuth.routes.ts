import "dotenv/config";

import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import {
  clearCustomerSessionCookie,
  createCustomerSessionCookie,
  createCustomerSessionToken,
  hashCustomerPassword,
  requireCustomer,
  verifyCustomerPassword,
} from "../lib/customerAuth.js";

const router = Router();
const googleClient = new OAuth2Client();

const CUSTOMER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  emailVerifiedAt: true,
} as const;

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const current = attempts.get(key);

  if (!current || current.resetAt <= now) {
    attempts.set(key, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  current.count += 1;
  return current.count > RATE_LIMIT_MAX_ATTEMPTS;
}

function clientKey(req: { ip?: string }, route: string): string {
  return `${route}:${req.ip || "unknown"}`;
}

function setCustomerSession(res: import("express").Response, customerId: string) {
  const token = createCustomerSessionToken(customerId);
  res.setHeader("Set-Cookie", createCustomerSessionCookie(token));
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }

  return email;
}

function isPrismaUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// Traditional email/password registration.
router.post("/register", async (req, res, next) => {
  try {
    if (isRateLimited(clientKey(req, "register"))) {
      res.status(429).json({
        success: false,
        message: "Too many attempts. Please try again later.",
      });
      return;
    }

    const firstName =
      typeof req.body.firstName === "string" ? req.body.firstName.trim() : "";
    const lastName =
      typeof req.body.lastName === "string" ? req.body.lastName.trim() : "";
    const email = normalizeEmail(req.body.email);
    const password =
      typeof req.body.password === "string" ? req.body.password : "";
    const phone =
      typeof req.body.phone === "string" && req.body.phone.trim()
        ? req.body.phone.trim()
        : null;

    if (
      !firstName ||
      firstName.length > 80 ||
      !lastName ||
      lastName.length > 80 ||
      !email ||
      password.length < 12 ||
      password.length > 128 ||
      (phone !== null && phone.length > 30)
    ) {
      res.status(400).json({
        success: false,
        message:
          "Enter a valid first name, last name and email. Passwords must be between 12 and 128 characters.",
      });
      return;
    }

    const existing = await prisma.customer.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please sign in.",
      });
      return;
    }

    const passwordHash = await hashCustomerPassword(password);
    const customer = await prisma.customer.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        passwordHash,
      },
      select: CUSTOMER_SELECT,
    });

    setCustomerSession(res, customer.id);
    res.status(201).json({ success: true, customer });
  } catch (error) {
    if (isPrismaUniqueError(error)) {
      res.status(409).json({
        success: false,
        message: "An account with these details already exists.",
      });
      return;
    }

    next(error);
  }
});

// Traditional email/password sign-in.
router.post("/login", async (req, res, next) => {
  try {
    if (isRateLimited(clientKey(req, "login"))) {
      res.status(429).json({
        success: false,
        message: "Too many attempts. Please try again later.",
      });
      return;
    }

    const email = normalizeEmail(req.body.email);
    const password =
      typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password || password.length > 128) {
      res.status(400).json({
        success: false,
        message: "Enter your email address and password.",
      });
      return;
    }

    const customer = await prisma.customer.findUnique({
      where: { email },
      select: {
        ...CUSTOMER_SELECT,
        passwordHash: true,
      },
    });

    if (
      !customer?.passwordHash ||
      !(await verifyCustomerPassword(password, customer.passwordHash))
    ) {
      res.status(401).json({
        success: false,
        message: "Email or password is incorrect.",
      });
      return;
    }

    const { passwordHash: _passwordHash, ...safeCustomer } = customer;
    setCustomerSession(res, customer.id);
    res.json({ success: true, customer: safeCustomer });
  } catch (error) {
    next(error);
  }
});

// Google sign-in. The backend verifies the ID token before using its claims.
router.post("/google", async (req, res, next) => {
  try {
    if (isRateLimited(clientKey(req, "google"))) {
      res.status(429).json({
        success: false,
        message: "Too many attempts. Please try again later.",
      });
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const idToken =
      typeof req.body.idToken === "string" ? req.body.idToken : "";

    if (!clientId) {
      res.status(503).json({
        success: false,
        message: "Google sign-in is not configured yet.",
      });
      return;
    }

    if (!idToken || idToken.length > 10000) {
      res.status(400).json({
        success: false,
        message: "A valid Google sign-in token is required.",
      });
      return;
    }

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (
      !payload?.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      res.status(401).json({
        success: false,
        message: "Google could not verify this account's email address.",
      });
      return;
    }

    const email = normalizeEmail(payload.email);
    if (!email) {
      res.status(400).json({
        success: false,
        message: "Google returned an invalid email address.",
      });
      return;
    }

    let customer = await prisma.customer.findUnique({
      where: { googleId: payload.sub },
      select: CUSTOMER_SELECT,
    });

    if (!customer) {
      const existingByEmail = await prisma.customer.findUnique({
        where: { email },
        select: {
          id: true,
          googleId: true,
        },
      });

      if (existingByEmail?.googleId && existingByEmail.googleId !== payload.sub) {
        res.status(409).json({
          success: false,
          message: "This email is already linked to another Google account.",
        });
        return;
      }

      const displayName =
        typeof payload.name === "string" ? payload.name.trim() : "";
      const nameParts = displayName.split(/\s+/).filter(Boolean);
      const firstName =
        (typeof payload.given_name === "string" && payload.given_name.trim()) ||
        nameParts[0] ||
        "Customer";
      const lastName =
        (typeof payload.family_name === "string" && payload.family_name.trim()) ||
        nameParts.slice(1).join(" ") ||
        "Account";

      if (existingByEmail) {
        customer = await prisma.customer.update({
          where: { id: existingByEmail.id },
          data: {
            googleId: payload.sub,
            emailVerifiedAt: new Date(),
          },
          select: CUSTOMER_SELECT,
        });
      } else {
        customer = await prisma.customer.create({
          data: {
            email,
            googleId: payload.sub,
            firstName: firstName.slice(0, 80),
            lastName: lastName.slice(0, 80),
            emailVerifiedAt: new Date(),
          },
          select: CUSTOMER_SELECT,
        });
      }
    }

    setCustomerSession(res, customer.id);
    res.json({ success: true, customer });
  } catch (error) {
    if (isPrismaUniqueError(error)) {
      res.status(409).json({
        success: false,
        message: "This Google account could not be linked to the customer account.",
      });
      return;
    }

    next(error);
  }
});

// Return the signed-in customer's safe profile.
router.get("/me", requireCustomer, (_req, res) => {
  res.json({
    success: true,
    customer: res.locals.customer,
  });
});

// End the customer session only; administrator sessions are unaffected.
router.post("/logout", (_req, res) => {
  res.setHeader("Set-Cookie", clearCustomerSessionCookie());
  res.json({ success: true });
});

export default router;
