import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { captcha, emailOTP } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import type { Env } from "./env";
import { isAllowedEmail } from "./env";
import { schema, user } from "./schema";
import { sendLoginCode } from "./email";

export const SESSION_DAYS = 7;

export function createAuth(env: Env, request: Request) {
  const origin = env.BETTER_AUTH_URL || new URL(request.url).origin;
  const { hostname } = new URL(origin);
  const isLocal = hostname === "localhost";
  const db = drizzle(env.DB, { schema });

  return betterAuth({
    appName: "Saanj Admin",
    baseURL: origin,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [origin],
    database: drizzleAdapter(db, { provider: "sqlite", schema }),

    // No passwords at all: passkeys first, email code + recovery code as backup.
    emailAndPassword: { enabled: false },

    session: {
      expiresIn: 60 * 60 * 24 * SESSION_DAYS,
      updateAge: 60 * 60 * 24,
    },

    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/email-otp/send-verification-otp": { window: 600, max: 5 },
        "/passkey/generate-authenticate-options": { window: 60, max: 10 },
        "/passkey/verify-authentication": { window: 60, max: 10 },
      },
    },

    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      useSecureCookies: !isLocal,
      defaultCookieAttributes: { httpOnly: true, secure: !isLocal, sameSite: "strict" },
    },

    databaseHooks: {
      // Sign-up only "works" for an allowed email (the very first sign-in).
      user: {
        create: {
          before: async (u) => (isAllowedEmail(env, u.email) ? { data: u } : false),
        },
      },
      // Every new session is re-checked, so removing an email from ADMIN_EMAILS locks it out.
      session: {
        create: {
          before: async (s) => {
            const row = await db.select({ email: user.email }).from(user).where(eq(user.id, s.userId)).get();
            return row && isAllowedEmail(env, row.email) ? { data: s } : false;
          },
        },
      },
    },

    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 5,
        storeOTP: "hashed",
        disableSignUp: false,
        sendVerificationOTP: async ({ email, otp, type }) => {
          // Same response for every email, but only admins actually get a code.
          if (type !== "sign-in" || !isAllowedEmail(env, email)) return;
          await sendLoginCode(env, request, email, otp);
        },
      }),
      passkey({
        rpID: hostname,
        rpName: "Saanj Admin",
        origin,
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
      }),
      ...(env.TURNSTILE_SECRET_KEY
        ? [
            captcha({
              provider: "cloudflare-turnstile",
              secretKey: env.TURNSTILE_SECRET_KEY,
              endpoints: ["/email-otp/send-verification-otp"],
            }),
          ]
        : []),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
