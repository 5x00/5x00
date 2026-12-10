import { homePage, siteSettings, work, workType } from "./documents";
import {
  altImage,
  imageBlock,
  labelValue,
  media,
  pairBlock,
  textBlock,
  videoBlock,
} from "./objects";

export const schemaTypes = [
  // Documents
  work,
  workType,
  homePage,
  siteSettings,
  // Objects
  altImage,
  media,
  imageBlock,
  videoBlock,
  textBlock,
  pairBlock,
  labelValue,
];

/** Documents that exist exactly once, with fixed ids. */
export const SINGLETONS = ["homePage", "siteSettings"] as const;
