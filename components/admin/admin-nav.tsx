"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ExternalLink, LogOut, Settings2 } from "lucide-react";
import { logoutAction } from "@/app/admin/login/actions";
import { gumroadLink, isGumroadReady } from "@/lib/checkout";

const LINKS = [
  { href: "/admin/books", label: "Books", hint: "Create, edit, upload", icon: BookOpen },
  { href: "/admin/settings", label: "Settings", hint: "Connection & access", icon: Settings2 },
];

export function AdminNav({
  gumroadUrl = "",
  onNavigate,
}: {
  gumroadUrl?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="grid gap-1">
      {LINKS.map(({ href, label, hint, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline transition-all ${
              active
                ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-lg border ${
                active
                  ? "border-lawn-400/40 bg-lawn-400/15 text-lawn-200"
                  : "border-white/10 bg-white/5 text-white/50 group-hover:text-white"
              }`}
            >
              <Icon className="size-[1.05rem]" strokeWidth={1.8} />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.88rem] font-semibold">{label}</span>
              <span className="block truncate text-[0.7rem] text-white/40">{hint}</span>
            </span>
          </Link>
        );
      })}

      <div className="mt-2 border-t border-white/10 pt-2">
        <a
          href={gumroadLink(gumroadUrl)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className="group flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline transition-all text-white/60 hover:bg-white/5 hover:text-white"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/50 group-hover:text-white">
            <ExternalLink className="size-[1.05rem]" strokeWidth={1.8} />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.88rem] font-semibold">Gumroad</span>
            <span className="block truncate text-[0.7rem] text-white/40">
              {isGumroadReady(gumroadUrl) ? "Open product page" : "Set link in Settings"}
            </span>
          </span>
        </a>
        <form action={logoutAction}>
          <button
            type="submit"
            onClick={onNavigate}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all text-white/60 hover:bg-white/5 hover:text-white"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/50 group-hover:text-white">
              <LogOut className="size-[1.05rem]" strokeWidth={1.8} />
            </span>
            <span className="block text-[0.88rem] font-semibold">Sign out</span>
          </button>
        </form>
      </div>
    </nav>
  );
}
