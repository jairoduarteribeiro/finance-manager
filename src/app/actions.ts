"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  access,
  accessFromCookies,
  authenticate,
  beginMfa,
  changePassword,
  createAccount,
  destinationWithReason,
  identityPaths,
  publicIdentityError,
  recentVerificationExpiresAt,
  recover,
  resetPassword,
  resetSecondFactor,
  safeMfaNextPath,
  signOut,
  verifyMfa,
} from "@/modules/identity/composition";
import type { FormState } from "@/modules/identity/presentation/components";

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

async function submit(
  work: () => Promise<FormState | string>,
  values?: Record<string, string>,
): Promise<FormState> {
  let result: FormState | string;
  try {
    result = await work();
  } catch (error) {
    return {
      error: publicIdentityError(error) ?? "operationFailed",
      ...(values ? { values } : {}),
    };
  }
  if (typeof result === "string") redirect(result);
  return result;
}

export async function loginAction(_state: FormState, form: FormData) {
  const username = field(form, "username");
  return submit(() => authenticate(username, field(form, "password")), {
    username,
  });
}

export async function verifyAction(_state: FormState, form: FormData) {
  const rawNext = field(form, "next");
  const next = safeMfaNextPath(rawNext);
  return submit(async () => {
    await verifyMfa(field(form, "code"), false);
    if (next === identityPaths.access) {
      const current = (await accessFromCookies()) ?? (await access());
      if (current) return destinationWithReason(current, new Date());
    }
    if (next === identityPaths.financialWorkspace) {
      return `${next}?status=mfa-verified`;
    }
    return next;
  });
}

export async function verifyInlineAction(_state: FormState, form: FormData) {
  return submit(async () => {
    await verifyMfa(field(form, "code"), false);
    const current = await access();
    const expiresAt = current ? recentVerificationExpiresAt(current) : null;
    return {
      verified: true,
      ...(expiresAt ? { verifiedUntil: expiresAt.toISOString() } : {}),
    };
  });
}

export async function enrollAction(_state: FormState, form: FormData) {
  return submit(() => beginMfa(field(form, "password")));
}

export async function changeAction(_state: FormState, form: FormData) {
  return submit(async () => {
    const password = field(form, "replacement");
    if (password !== field(form, "confirmation"))
      return { error: "passwordsDoNotMatch" };
    const current = form.has("password") ? field(form, "password") : null;
    return changePassword(current, password);
  });
}

export async function createAction(_state: FormState, form: FormData) {
  const details = {
    name: field(form, "name"),
    username: field(form, "username"),
    email: field(form, "email"),
  };
  return submit(async () => {
    const password = await createAccount(details);
    revalidatePath(identityPaths.admin);
    return {
      password,
      createdAccount: {
        name: details.name.trim(),
        username: details.username.trim().toLowerCase(),
      },
    };
  }, details);
}

export async function resetAction(_state: FormState, form: FormData) {
  return submit(async () => {
    const password = await resetPassword(field(form, "userId"));
    revalidatePath(identityPaths.admin);
    return { password, resetKind: "password" };
  });
}

export async function resetMfaAction(_state: FormState, form: FormData) {
  return submit(async () => {
    const password = await resetSecondFactor(field(form, "userId"));
    revalidatePath(identityPaths.admin);
    return { password, resetKind: "mfa" };
  });
}

export async function recoverAction(_state: FormState, form: FormData) {
  const username = field(form, "username");
  return submit(
    async () => {
      await recover(username, field(form, "password"), field(form, "code"));
      return identityPaths.setupMfa;
    },
    { username },
  );
}

export async function logoutAction() {
  await signOut();
  redirect(identityPaths.signIn);
}
