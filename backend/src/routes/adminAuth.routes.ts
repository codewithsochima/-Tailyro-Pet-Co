import { Router } from "express";
import {
  createAdminSessionCookie,
  clearAdminSessionCookie,
  createAdminSessionToken,
  hashAdminPassword,
  requireAdmin,
  verifyAdminPassword,
} from "../lib/adminAuth.js";
import { prisma } from "../lib/prisma.js";
import { timingSafeEqual } from "node:crypto";

const router = Router();

type PublicAdmin = {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "SUPER_ADMIN";
};

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function safeEqual(first: string, second: string): boolean {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);

  return (
    firstBuffer.length === secondBuffer.length &&
    timingSafeEqual(firstBuffer, secondBuffer)
  );
}

function getAttemptKey(ip: string | undefined, email: string): string {
  return `${ip ?? "unknown"}:${email.toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const current = loginAttempts.get(key);

  if (!current || current.resetAt <= now) {
    loginAttempts.set(key, {
      count: 1,
      resetAt: now + LOGIN_WINDOW_MS,
    });
    return false;
  }

  current.count += 1;
  return current.count > MAX_LOGIN_ATTEMPTS;
}

function clearLoginAttempts(key: string): void {
  loginAttempts.delete(key);
}

function setSessionCookie(res: Parameters<typeof router.post>[1] extends never ? never : any, adminId: string) {
  const token = createAdminSessionToken(adminId);
  res.setHeader("Set-Cookie", createAdminSessionCookie(token));
}

function publicAdmin(admin: PublicAdmin) {
  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.fullName,
    role: admin.role,
  };
}

// Create the first administrator once, using a secret stored only in the backend environment.
// Remove ADMIN_SETUP_SECRET after the first admin account has been created.
router.post("/setup", async (req, res) => {
  try {
    const setupSecret = process.env.ADMIN_SETUP_SECRET;
    const suppliedSecret = req.header("x-admin-setup-secret");

    if (
      !setupSecret ||
      setupSecret.length < 32 ||
      !suppliedSecret ||
      !safeEqual(suppliedSecret, setupSecret)
    ) {
      return res.status(404).json({
        success: false,
        message: "Setup is unavailable.",
      });
    }

    const existingAdminCount = await prisma.adminUser.count();

    if (existingAdminCount > 0) {
      return res.status(409).json({
        success: false,
        message: "An administrator account has already been created.",
      });
    }

    const { email, password, fullName } = req.body ?? {};

    if (
      !isText(email) ||
      !isText(password) ||
      !isText(fullName) ||
      !isValidEmail(email.trim()) ||
      password.length < 12 ||
      password.length > 128 ||
      fullName.trim().length < 2 ||
      fullName.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Provide a valid email, a full name, and a password between 12 and 128 characters.",
      });
    }

    const passwordHash = await hashAdminPassword(password);

    const admin = await prisma.adminUser.create({
      data: {
        email: email.trim().toLowerCase(),
        passwordHash,
        fullName: fullName.trim(),
        role: "SUPER_ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
      },
    });

    setSessionCookie(res, admin.id);

    return res.status(201).json({
      success: true,
      message: "Administrator account created.",
      admin: publicAdmin(admin),
    });
  } catch (error) {
    console.error("Admin setup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create the administrator account.",
    });
  }
});

// Administrator sign-in
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      !isText(email) ||
      !isText(password) ||
      !isValidEmail(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address and password.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const attemptKey = getAttemptKey(req.ip, normalizedEmail);

    if (isRateLimited(attemptKey)) {
      return res.status(429).json({
        success: false,
        message: "Too many sign-in attempts. Please try again in 15 minutes.",
      });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (
      !admin ||
      !admin.isActive ||
      !(await verifyAdminPassword(password, admin.passwordHash))
    ) {
      return res.status(401).json({
        success: false,
        message: "The email or password is incorrect.",
      });
    }

    clearLoginAttempts(attemptKey);

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    setSessionCookie(res, admin.id);

    return res.json({
      success: true,
      message: "Signed in successfully.",
      admin: publicAdmin(admin),
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sign in.",
    });
  }
});

// Return the currently authenticated administrator
router.get("/me", requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    admin: res.locals.adminUser,
  });
});

// Administrator sign-out
router.post("/logout", requireAdmin, (_req, res) => {
  res.setHeader("Set-Cookie", clearAdminSessionCookie());

  return res.json({
    success: true,
    message: "Signed out successfully.",
  });
});

export default router;
