"use server";

import { redirect } from "next/navigation";
import { ADMIN_LOGIN_EMAIL, ADMIN_LOGIN_PASSWORD_HASH } from "@/lib/admin/credentials";
import { assertSameOrigin } from "@/lib/admin/csrf";
import { verifyPassword } from "@/lib/admin/password";
import { clearAdminSession, createAdminSession } from "@/lib/admin/session";
import { adminAccountsExist, getAdminByEmail } from "@/lib/admin/store";

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  await assertSameOrigin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  if (email === ADMIN_LOGIN_EMAIL) {
    if (!(await verifyPassword(password, ADMIN_LOGIN_PASSWORD_HASH))) {
      return { error: "Invalid email or password." };
    }
  } else {
    let admin;
    try {
      admin = await getAdminByEmail(email);
    } catch (error) {
      console.error("Admin sign-in lookup failed", error);
      return { error: "The database is unavailable. Try again shortly." };
    }

    if (!admin) {
      const configured = await adminAccountsExist().catch(() => true);
      return {
        error: configured
          ? "Invalid email or password."
          : "No admin account exists. Run db:setup with ADMIN_EMAIL and ADMIN_PASSWORD set.",
      };
    }

    if (!(await verifyPassword(password, admin.passwordHash))) {
      return { error: "Invalid email or password." };
    }
  }

  try {
    await createAdminSession(email);
  } catch (error) {
    console.error("Admin session creation failed", error);
    return { error: "Sign-in is misconfigured. Check ADMIN_SESSION_SECRET." };
  }

  redirect("/admin/books");
}

export async function logoutAction(): Promise<void> {
  await clearAdminSession();
  redirect("/admin/login");
}
