"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Check, ExternalLink, Save } from "lucide-react";
import {
  saveGumroadUrlAction,
  type GumroadSettingsState,
} from "@/app/admin/(dashboard)/settings/actions";
import { gumroadLink, isGumroadReady } from "@/lib/checkout";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-xl bg-lawn-700 px-4 py-2.5 text-[0.86rem] font-bold text-white shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Save className="size-4" />
      {pending ? "Saving…" : "Save link"}
    </button>
  );
}

export function GumroadSettingsForm({ initialValue }: { initialValue: string }) {
  const [state, action] = useActionState<GumroadSettingsState, FormData>(
    saveGumroadUrlAction,
    {},
  );
  const value = state.value ?? initialValue;
  const ready = isGumroadReady(value);

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-2">
        <span className="text-[0.8rem] font-semibold text-ink-soft">Gumroad product link</span>
        <input
          key={value}
          type="url"
          name="gumroadUrl"
          defaultValue={value}
          placeholder="https://yourname.gumroad.com/l/your-product"
          className="h-11 w-full rounded-xl border border-linestrong bg-white px-3.5 text-[0.92rem] text-ink outline-none transition focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100"
        />
        <span className="text-[0.74rem] leading-relaxed text-ink-faint">
          Used when a book has no Gumroad link of its own. Only gumroad.com and gum.co links are
          accepted.
        </span>
      </label>

      {state.error ? (
        <p className="inline-flex items-center gap-2 rounded-xl border border-danger/20 bg-danger-bg px-3 py-2 text-[0.8rem] font-semibold text-danger">
          <AlertCircle className="size-4 shrink-0" />
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p className="inline-flex items-center gap-2 rounded-xl border border-lawn-100 bg-lawn-50 px-3 py-2 text-[0.8rem] font-semibold text-lawn-800">
          <Check className="size-4 shrink-0" />
          Link saved to the database.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <SubmitButton />
        {ready ? (
          <a
            href={gumroadLink(value)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-lawn-100 bg-lawn-50 px-3 py-2.5 text-[0.82rem] font-semibold text-lawn-800 no-underline transition-colors hover:bg-lawn-100"
          >
            <ExternalLink className="size-3.5" />
            Open saved link
          </a>
        ) : null}
      </div>
    </form>
  );
}
