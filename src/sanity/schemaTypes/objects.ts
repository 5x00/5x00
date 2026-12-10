import { defineArrayMember, defineField, defineType } from "sanity";

/** Image with hotspot/crop and required alt text. */
export const altImage = defineType({
  name: "altImage",
  title: "Image",
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Alt text",
      type: "string",
      description: "Describe the image for screen readers.",
      validation: (rule) => rule.required(),
    }),
  ],
});

/**
 * One piece of media: an image, a Mux video (long or important films) or a
 * video file (short muted loops under ~10 MB). Open decision #6.
 */
export const media = defineType({
  name: "media",
  title: "Media",
  type: "object",
  fields: [
    defineField({
      name: "kind",
      type: "string",
      initialValue: "image",
      options: {
        layout: "radio",
        direction: "horizontal",
        list: [
          { title: "Image", value: "image" },
          { title: "Video (Mux)", value: "mux" },
          { title: "Video file (short loop)", value: "file" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "image",
      type: "altImage",
      hidden: ({ parent }) => parent?.kind !== "image",
    }),
    defineField({
      name: "muxVideo",
      title: "Mux video",
      type: "mux.video",
      hidden: ({ parent }) => parent?.kind !== "mux",
    }),
    defineField({
      name: "videoFile",
      title: "Video file",
      type: "file",
      options: { accept: "video/mp4,video/webm" },
      hidden: ({ parent }) => parent?.kind !== "file",
    }),
    defineField({
      name: "poster",
      type: "altImage",
      description: "Shown before the video plays.",
      hidden: ({ parent }) => parent?.kind === "image",
    }),
    defineField({
      name: "autoplayLoop",
      title: "Autoplay muted loop",
      type: "boolean",
      initialValue: true,
      hidden: ({ parent }) => parent?.kind === "image",
    }),
  ],
  preview: {
    select: { kind: "kind", image: "image", poster: "poster" },
    prepare: ({ kind, image, poster }) => ({
      title:
        kind === "image"
          ? "Image"
          : kind === "mux"
            ? "Mux video"
            : "Video file",
      media: image ?? poster,
    }),
  },
});

const layoutField = defineField({
  name: "layout",
  type: "string",
  initialValue: "full",
  options: {
    layout: "radio",
    direction: "horizontal",
    list: [
      { title: "Full", value: "full" },
      { title: "Half", value: "half" },
      { title: "Third", value: "third" },
    ],
  },
});

const captionField = defineField({ name: "caption", type: "string" });

export const imageBlock = defineType({
  name: "imageBlock",
  title: "Image",
  type: "object",
  fields: [
    defineField({
      name: "image",
      type: "altImage",
      validation: (rule) => rule.required(),
    }),
    layoutField,
    captionField,
  ],
  preview: {
    select: { media: "image", layout: "layout", caption: "caption" },
    prepare: ({ media, layout, caption }) => ({
      title: caption || "Image",
      subtitle: layout,
      media,
    }),
  },
});

export const videoBlock = defineType({
  name: "videoBlock",
  title: "Video",
  type: "object",
  fields: [
    defineField({
      name: "video",
      type: "media",
      initialValue: { kind: "mux", autoplayLoop: true },
      validation: (rule) =>
        rule.custom((value: { kind?: string } | undefined) =>
          value?.kind === "image" ? "Use an Image block for images" : true,
        ),
    }),
    layoutField,
    captionField,
  ],
  preview: {
    select: { media: "video.poster", caption: "caption" },
    prepare: ({ media, caption }) => ({ title: caption || "Video", media }),
  },
});

export const textBlock = defineType({
  name: "textBlock",
  title: "Text",
  type: "object",
  fields: [
    defineField({
      name: "body",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [{ title: "Normal", value: "normal" }],
          lists: [],
        }),
      ],
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { body: "body" },
    prepare: ({ body }) => ({
      title:
        body?.[0]?.children
          ?.map((child: { text?: string }) => child.text)
          .join("") || "Text",
      subtitle: "Text",
    }),
  },
});

export const pairBlock = defineType({
  name: "pairBlock",
  title: "Pair",
  type: "object",
  fields: [
    defineField({
      name: "items",
      type: "array",
      of: [defineArrayMember({ type: "media" })],
      validation: (rule) => rule.required().length(2),
    }),
    captionField,
  ],
  preview: {
    select: { media: "items.0.image", caption: "caption" },
    prepare: ({ media, caption }) => ({
      title: caption || "Pair",
      subtitle: "Two media side by side",
      media,
    }),
  },
});

export const labelValue = defineType({
  name: "labelValue",
  title: "Label / value",
  type: "object",
  fields: [
    defineField({
      name: "label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "value",
      type: "string",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: { select: { title: "label", subtitle: "value" } },
});
