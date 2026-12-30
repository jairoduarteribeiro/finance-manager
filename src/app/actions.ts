"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  authenticate,
  publicIdentityError,
  beginMfa,
  changePassword,
  createAccount,
  recover,
  resetPassword,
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
): Promise<FormState> {
  let result: FormState | string;
  try {
    result = await work();
  } catch (error) {
    const message = publicIdentityError(error);
    if (message) return { error: message };
    return {
      error:
        "Não foi possível concluir a operação. Confira os dados e tente novamente.",
    };
  }
  if (typeof result === "string") redirect(result);
  return result;
}

export async function loginAction(_state: FormState, form: FormData) {
  return submit(() =>
    authenticate(field(form, "username"), field(form, "password")),
  );
}

export async function verifyAction(_state: FormState, form: FormData) {
  return submit(async () => {
    await verifyMfa(field(form, "code"), false);
    return "/acesso";
  });
}

export async function enrollAction(_state: FormState, form: FormData) {
  return submit(() => beginMfa(field(form, "password")));
}

export async function changeAction(_state: FormState, form: FormData) {
  return submit(async () => {
    const password = field(form, "replacement");
    if (password !== field(form, "confirmation"))
      return { error: "As senhas precisam coincidir." };
    return changePassword(field(form, "password"), password);
  });
}

export async function createAction(_state: FormState, form: FormData) {
  return submit(async () => {
    const password = await createAccount({
      name: field(form, "name"),
      username: field(form, "username"),
      email: field(form, "email"),
    });
    revalidatePath("/admin");
    return { password };
  });
}

export async function resetAction(_state: FormState, form: FormData) {
  return submit(async () => ({
    password: await resetPassword(field(form, "userId")),
  }));
}

export async function recoverAction(_state: FormState, form: FormData) {
  return submit(async () => {
    await recover(
      field(form, "username"),
      field(form, "password"),
      field(form, "code"),
    );
    return "/";
  });
}

export async function logoutAction() {
  await signOut();
  redirect("/");
}
