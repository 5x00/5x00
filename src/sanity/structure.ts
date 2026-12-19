import type { StructureResolver } from "sanity/structure";

// Desk (plan §3.2): the two singletons pinned at the top, then Works (their
// order is a number on each work) and Categories.
export const structure: StructureResolver = (S) =>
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
      S.documentTypeListItem("work").title("Works"),
      S.documentTypeListItem("workType").title("Categories"),
    ]);
