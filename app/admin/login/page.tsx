import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { LeafLogo } from "@/components/logo";
import { getAdminSession } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin/books");

  return (
    <main id="main" className="grid min-h-screen place-items-center bg-[#f6f7f4] px-4 py-12">
      <div className="grid w-full max-w-[26rem] gap-6">
        <div className="flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-lawn-800 text-white">
            <LeafLogo className="size-7" />
          </span>
          <p className="m-0 mt-4 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-lawn-700">
            Book catalog
          </p>
          <h1 className="mt-1 font-serif text-[1.9rem] font-semibold tracking-tight text-ink">
            Admin sign in
          </h1>
          <p className="m-0 mt-1 text-[0.88rem] text-ink-soft">
            Sign in to manage guide books and checkout links.
          </p>
        </div>
        <section className="rounded-[18px] border border-line bg-white p-6 shadow-sm">
          <LoginForm />
        </section>
        <Link
          href="/"
          className="text-center text-[0.82rem] font-semibold text-lawn-700 no-underline hover:underline"
        >
          Back to the book catalog
        </Link>
      </div>
    </main>
  );
}
