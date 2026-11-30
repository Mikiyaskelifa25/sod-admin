import Link from "next/link";
import { GumroadSettingsForm } from "@/components/admin/gumroad-settings-form";
import { getPool } from "@/lib/admin/db";
import { requireAdmin } from "@/lib/admin/session";
import { GUMROAD_URL_SETTING_KEY, getSiteSetting } from "@/lib/admin/store";
import { isGumroadReady } from "@/lib/checkout";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

function Status({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3.5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[0.9rem] font-semibold text-ink">{label}</p>
        <p className="m-0 mt-1 break-all text-[0.8rem] leading-relaxed text-ink-faint">{value}</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[0.76rem] font-bold ${
          ok ? "bg-lawn-50 text-lawn-800" : "bg-danger-bg text-danger"
        }`}
      >
        {ok ? "Ready" : "Not set"}
      </span>
    </div>
  );
}

export default async function AdminSettingsPage() {
  const session = await requireAdmin();
  let dbReady = false;
  let gumroadUrl = "";
  try {
    await getPool().query("SELECT 1");
    dbReady = true;
    gumroadUrl = await getSiteSetting(GUMROAD_URL_SETTING_KEY);
  } catch {
    dbReady = false;
  }

  return (
    <div className="grid max-w-[52rem] gap-6">
      <section>
        <p className="m-0 text-[0.78rem] font-bold uppercase tracking-[0.1em] text-lawn-700">
          Configuration
        </p>
        <h1 className="mt-1 font-serif text-[clamp(1.7rem,4vw,2.2rem)] font-semibold tracking-tight text-ink">
          Settings
        </h1>
        <p className="m-0 mt-1 text-[0.92rem] text-ink-soft">
          Configure payments, the book catalog, and admin access.
        </p>
      </section>

      <section className="rounded-[14px] border border-line bg-white p-5 shadow-sm">
        <Status
          label="Gumroad product link"
          value={gumroadUrl || "No link saved yet"}
          ok={isGumroadReady(gumroadUrl)}
        />
        <Status label="Database" value={dbReady ? "Connected" : "Connection failed"} ok={dbReady} />
        <Status
          label="Public site URL"
          value={SITE_URL}
          ok={!SITE_URL.includes("example.com")}
        />
        <Status label="Signed in as" value={session.email} ok />
      </section>

      <section className="rounded-[14px] border border-line bg-white p-5 shadow-sm">
        <h2 className="m-0 font-serif text-[1.15rem] font-semibold text-ink">
          Payment link
        </h2>
        <p className="m-0 mt-1 text-[0.84rem] text-ink-soft">
          Fallback for books without their own Gumroad link. Each book can set its own link in the
          book editor.
        </p>
        <div className="mt-5">
          <GumroadSettingsForm initialValue={gumroadUrl} />
        </div>
      </section>

      <section className="rounded-[14px] border border-lawn-100 bg-lawn-50 p-5">
        <h2 className="m-0 font-serif text-[1.15rem] font-semibold text-ink">
          Setup commands
        </h2>
        <p className="mt-2 text-[0.88rem] text-ink-soft">
          Run migrations and seed the book catalog with:
        </p>
        <code className="mt-3 block w-fit rounded-[10px] border border-lawn-100 bg-white px-3 py-2 text-[0.86rem] text-lawn-900">
          npm run db:setup
        </code>
        <p className="mt-3 text-[0.88rem] text-ink-soft">
          Keep <code>DATABASE_URL</code>, <code>DATABASE_SSL</code>, <code>ADMIN_EMAIL</code>,{" "}
          <code>ADMIN_PASSWORD</code> and <code>ADMIN_SESSION_SECRET</code> in server environment
          variables only.{" "}
          <Link
            href="/admin/books"
            className="font-semibold text-lawn-700 underline-offset-2 hover:underline"
          >
            Manage books →
          </Link>
        </p>
      </section>
    </div>
  );
}
