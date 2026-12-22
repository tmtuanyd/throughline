import { db } from "@/lib/db";
import type { AdAccountSource, CatalogSource } from "./types";

/** Reads the imported ad set. The workspace id is fixed at construction, so no call can reach another tenant. */
export const storedAdAccount = (workspaceId: string): AdAccountSource => ({
  listAds: () =>
    db.ad.findMany({ where: { workspaceId }, include: { days: { orderBy: { date: "asc" } } }, orderBy: { code: "asc" } }),
  listEvents: () => db.accountEvent.findMany({ where: { workspaceId }, orderBy: { date: "asc" } }),
});

export const storedCatalog = (workspaceId: string): CatalogSource => ({
  search: (query, limit) => {
    const words = query.split(/\s+/).filter((word) => word.length > 2);
    return db.product.findMany({
      where: {
        workspaceId,
        AND: words.map((word) => ({
          OR: [
            { title: { contains: word, mode: "insensitive" } },
            { type: { contains: word, mode: "insensitive" } },
            { description: { contains: word, mode: "insensitive" } },
          ],
        })),
      },
      orderBy: [{ available: "desc" }, { title: "asc" }],
      take: limit,
    });
  },
});
