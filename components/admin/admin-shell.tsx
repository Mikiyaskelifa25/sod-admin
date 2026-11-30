import type { ReactNode } from "react";
import { Database, ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { MobileAdminNav } from "@/components/admin/mobile-nav";
import { LeafLogo } from "@/components/logo";
import { GUMROAD_URL_SETTING_KEY, getSiteSetting } from "@/lib/admin/store";
import { gumroadLink, isGumroadReady } from "@/lib/checkout";

export async function AdminShell({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  const gumroadUrl = await getSiteSetting(GUMROAD_URL_SETTING_KEY).catch(() => "");
  const ready = isGumroadReady(gumroadUrl);

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <aside className="fixed inset-y-0 left-0 hidden w-[17rem] flex-col overflow-hidden bg-[linear-gradient(180deg,#173324_0%,#102419_100%)] px-4 py-6 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-[-6rem] size-72 rounded-full bg-lawn-500/10 blur-3xl"
        />
        <div className="relative px-2">
          <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/10 backdrop-blur">
            <LeafLogo className="size-6 text-white" />
          </span>
          <p className="mb-1 mt-5 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-lawn-300">
            Workspace
          </p>
          <p className="m-0 font-serif text-[1.3rem] font-semibold tracking-tight text-white">
            Book catalog
          </p>
          <p className="m-0 mt-1 text-[0.76rem] leading-relaxed text-white/45">
            Add, edit, and publish guide books.
          </p>
        </div>
        <div className="relative mt-8">
          <AdminNav gumroadUrl={gumroadUrl} />
        </div>
        <div className="relative mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-white/45">
            <Database className="size-3.5" />
            <span className="text-[0.68rem] font-bold uppercase tracking-[0.12em]">
              Signed in
            </span>
          </div>
          <p className="m-0 mt-2 truncate text-[0.82rem] font-medium text-white/85" title={email}>
            {email}
          </p>
        </div>
      </aside>

      <div className="lg:pl-[17rem]">
        <header className="sticky top-0 z-30 flex min-h-[68px] items-center gap-2 border-b border-line bg-white/90 px-4 backdrop-blur-xl sm:gap-3 sm:px-7">
          <MobileAdminNav gumroadUrl={gumroadUrl} />
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[0.66rem] font-bold uppercase tracking-[0.18em] text-ink-faint">
              Admin console
            </p>
            <p className="m-0 truncate text-[0.98rem] font-semibold text-ink sm:text-[1.05rem]">
              Book catalog
            </p>
          </div>
          <a
            href={gumroadLink(gumroadUrl)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Gumroad product page"
            title={
              ready ? "Open Gumroad product page" : "Set your Gumroad link in Settings"
            }
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-lawn-100 bg-lawn-50 px-2.5 py-1.5 text-[0.76rem] font-semibold text-lawn-800 no-underline transition-colors hover:bg-lawn-100 sm:px-3"
          >
            <ExternalLink className="size-3.5" />
            <span className="hidden sm:inline">Gumroad</span>
          </a>
        </header>

        <main id="main" className="mx-auto w-full max-w-[84rem] px-4 py-7 sm:px-7 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
