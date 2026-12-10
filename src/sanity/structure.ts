import type { StructureResolver } from "sanity/structure";
import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";

// Desk (plan §3.2): the two singletons pinned at the top, then Works
// (drag to reorder; the All Works list uses this order), then Work types.
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Home page")
        .id("homePage")
        .child(S.document().schemaType("homePage").documentId("homePage")),
      S.listItem()
        .title("Site settings")
        .id("siteSettings")
        .child(
          S.document().schemaType("siteSettings").documentId("siteSettings"),
        ),
      S.divider(),
      orderableDocumentListDeskItem({
        type: "work",
        title: "Works",
        S,
        context,
      }),
      S.documentTypeListItem("workType").title("Work types"),
    ]);
