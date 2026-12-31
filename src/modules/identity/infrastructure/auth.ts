import { AsyncLocalStorage } from "node:async_hooks";
import { betterAuth } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { nextCookies } from "better-auth/next-js";
import { twoFactor, username } from "better-auth/plugins";
import { prismaAdapter } from "@better-auth/prisma-adapter";

import { database } from "@/shared/infrastructure/database";
import { ADMIN_IDLE, SECOND, SESSION_MAX } from "../domain/policy";
import { hashPassword, verifyPassword } from "./credentials";

const version = new AsyncLocalStorage<number>();
type RecoverySessionRequest = {
  userId: string;
  credentialVersion: number;
  expiresAt: Date;
};
const recoveryRequest = new AsyncLocalStorage<RecoverySessionRequest>();

export function withCredentialVersion<Result>(
  value: number,
  work: () => Result,
) {
  return version.run(value, work);
}

export function createRecoverySession(input: RecoverySessionRequest) {
  return withCredentialVersion(input.credentialVersion, () =>
    recoveryRequest.run(input, () => auth().createRecoverySession({})),
  );
}

const recoverySessionPlugin = {
  id: "mfa-recovery-session",
  endpoints: {
    createRecoverySession: createAuthEndpoint(
      "/mfa-recovery/session",
      {
        method: "POST",
        metadata: { SERVER_ONLY: true },
      },
      async (ctx) => {
        const input = recoveryRequest.getStore();
        if (!input) {
          throw APIError.from("BAD_REQUEST", {
            code: "MISSING_RECOVERY_CONTEXT",
            message: "Recovery session context is required",
          });
        }
        const user = await ctx.context.internalAdapter.findUserById(
          input.userId,
        );
        if (!user) throw missingRecoveryUser();
        const session = await ctx.context.internalAdapter.createSession(
          user.id,
          true,
          recoveryFields(input),
          true,
        );
        await setSessionCookie(ctx, { session, user }, true, {
          maxAge: ADMIN_IDLE / SECOND,
        });
        return ctx.json({ sessionId: session.id });
      },
    ),
  },
};

function missingRecoveryUser() {
  return APIError.from("NOT_FOUND", {
    code: "USER_NOT_FOUND",
    message: "User not found",
  });
}

function recoveryFields(input: RecoverySessionRequest) {
  return {
    credentialVersion: input.credentialVersion,
    expiresAt: input.expiresAt,
    mfaRecoveryUntil: input.expiresAt,
  };
}

let instance: ReturnType<typeof createAuth> | undefined;

export function auth() {
  instance ??= createAuth();
  return instance.api;
}

// eslint-disable-next-line max-lines-per-function -- Keep the declarative Better Auth configuration together.
function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  const development = process.env.NODE_ENV === "development";
  if (!secret || !baseURL)
    throw new Error("Configure BETTER_AUTH_SECRET and BETTER_AUTH_URL");
  return betterAuth({
    appName: "Finance Manager",
    baseURL,
    secret,
    database: prismaAdapter(database(), {
      provider: "postgresql",
      transaction: true,
    }),
    telemetry: { enabled: false },
    logger: { disabled: true },
    session: {
      expiresIn: SESSION_MAX / SECOND,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
      additionalFields: {
        credentialVersion: { type: "number", input: false, returned: false },
        mfaRecoveryUntil: { type: "date", input: false, returned: false },
      },
    },
    advanced: {
      useSecureCookies: !development && baseURL !== "http://127.0.0.1:3100",
      ipAddress: { disableIpTracking: true },
    },
    databaseHooks: {
      session: {
        create: {
          before: (session) =>
            Promise.resolve({
              data: { ...session, credentialVersion: version.getStore() ?? -1 },
            }),
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 15,
      // Better Auth counts UTF-16 code units; the domain enforces 128 Unicode code points.
      maxPasswordLength: 256,
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => verifyPassword(hash, password),
      },
    },
    plugins: [
      username({
        minUsernameLength: 8,
        maxUsernameLength: 20,
        usernameValidator: (value) => /^[a-z]+$/.test(value),
      }),
      twoFactor({
        accountLockout: { maxFailedAttempts: 5 },
        twoFactorCookieMaxAge: 300,
      }),
      recoverySessionPlugin,
      nextCookies(),
    ],
  });
}
