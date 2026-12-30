import { AsyncLocalStorage } from "node:async_hooks";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { twoFactor, username } from "better-auth/plugins";
import { prismaAdapter } from "@better-auth/prisma-adapter";

import { database } from "@/shared/infrastructure/database";
import { SECOND, SESSION_MAX } from "../domain/policy";
import { hashPassword, verifyPassword } from "./credentials";

const version = new AsyncLocalStorage<number>();

export function withCredentialVersion<Result>(
  value: number,
  work: () => Result,
) {
  return version.run(value, work);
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
      maxPasswordLength: 128,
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
      nextCookies(),
    ],
  });
}
