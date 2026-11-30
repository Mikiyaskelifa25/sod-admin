"use server";

import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/admin/csrf";
import { GUMROAD_URL_SETTING_KEY, setSiteSetting } from "@/lib/admin/store";
import { requireAdmin } from "@/lib/admin/session";
import { isGumroadProductUrl } from "@/lib/checkout";

export interface GumroadSettingsState {
  error?: string;
  saved?: boolean;
  value?: string;
}

export async function saveGumroadUrlAction(
  _previous: GumroadSettingsState,
  formData: FormData,
): Promise<GumroadSettingsState> {
  await assertSameOrigin();
  const session = await requireAdmin();

  const value = String(formData.get("gumroadUrl") ?? "").trim();

  if (!value) return { error: "Enter your Gumroad product link.", value };
  if (!isGumroadProductUrl(value)) {
    return {
      error: "Enter a valid Gumroad product URL (gumroad.com or gum.co).",
      value,
    };
  }

  try {
    await setSiteSetting(GUMROAD_URL_SETTING_KEY, value, session.email);
  } catch (error) {
    console.error("Could not save Gumroad link", error);
    return { error: "Could not save the link. Try again.", value };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/admin/books");
  revalidatePath("/admin");
  return { saved: true, value };
}
