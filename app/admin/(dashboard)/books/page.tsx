import { BooksTable } from "@/components/admin/books-table";
import {
  GUMROAD_URL_SETTING_KEY,
  getSiteSetting,
  listAudit,
  listBooks,
} from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function AdminBooksPage() {
  const [books, audit, gumroadUrl] = await Promise.all([
    listBooks().catch((error: unknown) => {
      console.error("Could not load the admin catalog", error);
      return null;
    }),
    listAudit(12).catch(() => []),
    getSiteSetting(GUMROAD_URL_SETTING_KEY).catch(() => ""),
  ]);

  return (
    <BooksTable
      books={books ?? []}
      audit={audit}
      gumroadUrl={gumroadUrl}
      loadError={books === null}
    />
  );
}
