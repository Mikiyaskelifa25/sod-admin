"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AdminNav } from "./admin-nav";
import { LeafLogo } from "@/components/logo";

export function MobileAdminNav({ gumroadUrl = "" }: { gumroadUrl?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
        className="grid size-10 place-items-center rounded-xl border border-linestrong bg-white text-ink-soft"
      >
        <Menu className="size-[1.1rem]" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-[18rem] max-w-[88vw] overflow-y-auto bg-[linear-gradient(180deg,#173324_0%,#102419_100%)] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/10">
                <LeafLogo className="size-6 text-white" />
              </span>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setOpen(false)}
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/70"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mb-4 mt-5 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-lawn-300">
              Workspace
            </p>
            <AdminNav gumroadUrl={gumroadUrl} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
