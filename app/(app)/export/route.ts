import { getEverything } from "@/lib/books/queries";
import { exportCsv, type TransferRow } from "@/lib/books/transfer";

/** Télécharge toute la bibliothèque (lectures, en cours, envies) en CSV. */
export async function GET() {
  const books = await getEverything();
  const rows: TransferRow[] = books.flatMap((b) => {
    const base = {
      title: b.title,
      author: b.author,
      isbn: b.isbn,
      genre: b.genre,
      pages: b.pages,
      series: b.series,
      seriesIndex: b.series_index,
      lentTo: b.lent_to,
    };
    const none = { finishedOn: null, finishedYear: null, format: null, rating: null, favorite: false, comment: null };
    return [
      ...b.readings.map((r) => ({
        ...base,
        status: "lu" as const,
        finishedOn: r.finished_on,
        finishedYear: r.finished_year,
        format: r.format,
        rating: r.rating,
        favorite: r.favorite,
        comment: r.comment,
      })),
      ...(b.current_reads ? [{ ...base, ...none, status: "en_cours" as const }] : []),
      ...(b.wishes
        ? [
            {
              ...base,
              ...none,
              status: b.wishes.kind === "acheter" ? ("envie_acheter" as const) : ("envie_lire" as const),
            },
          ]
        : []),
    ];
  });

  const day = new Date().toISOString().slice(0, 10);
  return new Response(exportCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="equilivre-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
