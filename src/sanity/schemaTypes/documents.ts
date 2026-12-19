import {
  defineArrayMember,
  defineField,
  defineType,
  getPublishedId,
} from "sanity";
import { orderRankField } from "@sanity/orderable-document-list";

export const workType = defineType({
  name: "workType",
  title: "Category",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      type: "number",
      description:
        "Position in the All Works filter bar, and of its works in the list (lowest first).",
      initialValue: 0,
    }),
  ],
  orderings: [
    {
      title: "Filter order",
      name: "order",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
});

export const work = defineType({
  name: "work",
  title: "Work",
  type: "document",
  orderings: [
    {
      title: "Order, then name",
      name: "order",
      by: [
        { field: "order", direction: "asc" },
        { field: "title", direction: "asc" },
      ],
    },
  ],
  groups: [
    { name: "info", title: "Info", default: true },
    { name: "media", title: "Media" },
    { name: "credits", title: "Credits" },
  ],
  fields: [
    // Hidden. The old drag order; nothing reads it since R12.
    orderRankField({ type: "work" }),
    defineField({
      name: "title",
      type: "string",
      group: "info",
      description:
        "Client works: the brand name only. What you made goes in Type of work.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      group: "info",
      options: { source: "title" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "kind",
      title: "Type of work",
      description:
        'What you made, for example "Ad Campaign", "Support Assets" or "Spec Ad". Shown in round brackets after the title in All Works, before the year.',
      type: "string",
      group: "info",
      validation: (rule) => rule.max(30),
    }),
    defineField({
      name: "clientRole",
      title: "Client, agency or spec",
      description:
        "Whether the name below is the client or the agency you worked through. The work page labels it to match. Spec: uncommissioned, so no client is shown.",
      type: "string",
      group: "info",
      initialValue: "client",
      options: {
        layout: "radio",
        direction: "horizontal",
        list: [
          { title: "Client", value: "client" },
          { title: "Agency", value: "agency" },
          { title: "Spec", value: "spec" },
        ],
      },
    }),
    defineField({
      name: "client",
      title: "Client / agency name",
      type: "string",
      group: "info",
      hidden: ({ document }) => document?.clientRole === "spec",
    }),
    defineField({
      name: "year",
      type: "number",
      group: "info",
      validation: (rule) => rule.integer().min(2000).max(2100),
    }),
    defineField({
      name: "workTypes",
      title: "Categories",
      description:
        "The first one is the primary category: it sets which group the work sits in on the All Works list (Motion, then Image, then the rest).",
      type: "array",
      group: "info",
      of: [
        defineArrayMember({ type: "reference", to: [{ type: "workType" }] }),
      ],
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: "order",
      title: "Order in category",
      description:
        "Position among the works of its first category: 0 comes first, then 1, 2... Leave empty for automatic: those follow the numbered works, A to Z.",
      type: "number",
      group: "info",
      validation: (rule) => rule.integer().min(0),
    }),
    defineField({
      name: "role",
      type: "string",
      group: "info",
      description: 'For example "Creative direction, CG, AI pipeline".',
    }),
    defineField({
      name: "summary",
      type: "text",
      rows: 3,
      group: "info",
      description: "1–3 sentences.",
      validation: (rule) => rule.max(400),
    }),
    defineField({
      name: "externalLink",
      title: "External link",
      type: "url",
      group: "info",
    }),
    defineField({
      name: "isProduct",
      title: "Product",
      description:
        "A product you can use (an app, a tool, a repo). The work page shows its links below.",
      type: "boolean",
      group: "info",
      initialValue: false,
    }),
    defineField({
      name: "productLinks",
      title: "Product links",
      description:
        'Shown on the work page, in this order. For example "View product" or "GitHub".',
      type: "array",
      group: "info",
      hidden: ({ document }) => !document?.isProduct,
      of: [
        defineArrayMember({
          type: "object",
          name: "productLink",
          fields: [
            defineField({
              name: "label",
              type: "string",
              initialValue: "View product",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "url",
              title: "URL",
              type: "url",
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: "label", subtitle: "url" } },
        }),
      ],
    }),
    defineField({
      name: "relatedWorks",
      title: "Related works",
      description:
        "Works worth seeing next to this one, such as the pipeline behind a campaign. Shown on the work page above Other Works, in this order. One-way: add this work on the other one too if it should link back.",
      type: "array",
      group: "info",
      of: [
        defineArrayMember({
          type: "reference",
          to: [{ type: "work" }],
          options: {
            // A work can't relate to itself.
            filter: ({ document }) => ({
              filter: "_id != $id",
              params: { id: getPublishedId(document._id) },
            }),
          },
        }),
      ],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: "thumbnail",
      type: "altImage",
      group: "media",
      description: "Square. Used in the All Works list and Other Works.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "cardImage",
      title: "Card image",
      type: "altImage",
      group: "media",
      description: "Portrait 3:4. Used in the Selected Works carousel.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "cover",
      type: "media",
      group: "media",
      description: "Hero media at the top of the work page.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "gallery",
      type: "array",
      group: "media",
      of: [
        defineArrayMember({ type: "imageBlock" }),
        defineArrayMember({ type: "videoBlock" }),
        defineArrayMember({ type: "textBlock" }),
        defineArrayMember({ type: "pairBlock" }),
      ],
    }),
    defineField({
      name: "credits",
      type: "array",
      group: "credits",
      of: [defineArrayMember({ type: "labelValue" })],
    }),
  ],
  preview: {
    select: {
      title: "title",
      client: "client",
      year: "year",
      order: "order",
      category: "workTypes.0.title",
      media: "thumbnail",
    },
    prepare: ({ title, client, year, order, category, media }) => ({
      title,
      subtitle: [
        [category, order].filter((v) => v != null).join(" "),
        client,
        year,
      ]
        .filter(Boolean)
        .join(" · "),
      media,
    }),
  },
});

export const homePage = defineType({
  name: "homePage",
  title: "Home page",
  type: "document",
  groups: [
    { name: "lander", title: "Lander", default: true },
    { name: "about", title: "About" },
    { name: "works", title: "Selected works" },
  ],
  fields: [
    defineField({
      name: "heroLine1",
      title: "Headline line 1",
      description:
        "Page heading for search engines and screen readers (not shown since R4).",
      type: "string",
      group: "lander",
      initialValue: "Hello I'm",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "heroLine2",
      title: "Headline line 2",
      description: "Second half of the page heading (not shown since R4).",
      type: "string",
      group: "lander",
      initialValue: "Subin Krishna",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tagline",
      type: "string",
      group: "lander",
      initialValue: "CREATIVE DIRECTION & PRODUCTION",
    }),
    defineField({
      name: "heroImages",
      title: "Lander images",
      description:
        "At least 6. The lander's hover trail cycles through these, then the portrait (R6). Cropped square, so set a hotspot.",
      type: "array",
      group: "lander",
      of: [defineArrayMember({ type: "altImage" })],
      validation: (rule) => rule.required().min(6),
    }),
    defineField({
      name: "boardLabels",
      title: "Small labels",
      description:
        "Not shown on the site since R4 (kept so existing content is not lost).",
      type: "array",
      group: "lander",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "aboutLabel",
      title: "Label",
      description: "Screen-reader heading only (no visible label since R4).",
      type: "string",
      group: "about",
      initialValue: "About me",
    }),
    defineField({
      name: "aboutText",
      title: "Statement",
      description:
        "The lander statement. Its first sentence (if under ~48 characters) becomes the flickable carrom letters. Line breaks are kept.",
      type: "text",
      rows: 6,
      group: "about",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "portrait",
      type: "altImage",
      description: "Last image of the lander's hover trail (R6).",
      group: "about",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "aboutImages",
      title: "Extra images",
      description:
        "Not shown on the site since R4 (kept so existing content is not lost).",
      type: "array",
      group: "about",
      of: [defineArrayMember({ type: "altImage" })],
      validation: (rule) => rule.max(2),
    }),
    defineField({
      name: "profileFacts",
      title: "Profile card",
      description:
        "Position, experience, current company, etc. Not shown since R6 (the lander cards were removed).",
      type: "array",
      group: "about",
      of: [defineArrayMember({ type: "labelValue" })],
      validation: (rule) => rule.max(6),
    }),
    defineField({
      name: "location",
      type: "string",
      group: "about",
      description:
        "Shown top-right on the lander and in the footer, with the live local time.",
      initialValue: "Kozhikode, India",
    }),
    defineField({
      name: "timeZone",
      title: "Time zone",
      type: "string",
      group: "about",
      description: "IANA name, used for the live clock.",
      initialValue: "Asia/Kolkata",
    }),
    defineField({
      name: "selectedWorks",
      title: "Selected works",
      description: "Exactly 6, in carousel order.",
      type: "array",
      group: "works",
      of: [defineArrayMember({ type: "reference", to: [{ type: "work" }] })],
      validation: (rule) => rule.required().length(6).unique(),
    }),
  ],
  preview: { prepare: () => ({ title: "Home page" }) },
});

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({
      name: "email",
      type: "string",
      validation: (rule) => rule.required().email(),
    }),
    defineField({ name: "instagramUrl", title: "Instagram URL", type: "url" }),
    defineField({ name: "linkedinUrl", title: "LinkedIn URL", type: "url" }),
    defineField({
      name: "showreelUrl",
      title: "Showreel URL",
      description: "e.g. a YouTube link. Shown in the contact card and footer.",
      type: "url",
    }),
    defineField({
      name: "portfolioUrl",
      title: "Portfolio URL",
      description:
        'Portfolio PDF or page. Until set, the site shows "Portfolio [ Soon ]".',
      type: "url",
    }),
    defineField({
      name: "footerHeadline",
      title: "Footer headline",
      type: "string",
      initialValue: "Let's make something [→]",
    }),
    defineField({
      name: "seo",
      title: "SEO defaults",
      type: "object",
      fields: [
        defineField({ name: "title", type: "string" }),
        defineField({ name: "description", type: "text", rows: 3 }),
        defineField({ name: "ogImage", title: "OG image", type: "image" }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
