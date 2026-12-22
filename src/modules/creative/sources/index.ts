import { commonsReferences } from "./commons";
import type { AdAccountSource, CatalogSource, QuoteCheckSource, VisualReferenceSource } from "./types";
import { webPages } from "./web-page";
import { storedAdAccount, storedCatalog } from "./workspace-db";

export interface Sources {
  ads: AdAccountSource;
  catalog: CatalogSource;
  references: VisualReferenceSource;
  pages: QuoteCheckSource;
}

export const sourcesFor = (workspaceId: string): Sources => ({
  ads: storedAdAccount(workspaceId),
  catalog: storedCatalog(workspaceId),
  references: commonsReferences,
  pages: webPages,
});
