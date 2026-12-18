// Result shapes of the queries in ./queries.ts. Hand-written for now; swap
// for `sanity typegen` output if the schema grows.

export type SanityImage = {
  _type: "image" | "altImage";
  alt?: string;
  crop?: { top: number; bottom: number; left: number; right: number };
  hotspot?: { x: number; y: number; width: number; height: number };
  asset: {
    _id: string;
    url: string;
    metadata?: {
      lqip?: string;
      dimensions?: { width: number; height: number; aspectRatio: number };
    };
  } | null;
};

export type WorkTypeRef = { _id: string; title: string; slug: string };

export type Media = {
  kind: "image" | "mux" | "file";
  autoplayLoop?: boolean;
  image?: SanityImage | null;
  poster?: SanityImage | null;
  muxPlaybackId?: string | null;
  videoUrl?: string | null;
};

export type LabelValue = { label: string; value: string };

/** Labels the client on the work page; "spec" shows no client. */
export type ClientRole = "client" | "agency" | "spec";

export type ProductLink = { _key: string; label?: string; url: string };

export type SiteSettings = {
  email: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  showreelUrl?: string;
  portfolioUrl?: string;
  footerHeadline?: string;
  seo?: { title?: string; description?: string; ogImage?: SanityImage | null };
} | null;

export type WorkListItem = {
  _id: string;
  title: string;
  slug: string;
  /** Home query only: the All Works subtitles, (kind) [ year ]. */
  kind?: string | null;
  year?: number | null;
  thumbnail: SanityImage;
  /** 3:4 card, for the All Works hover preview (home query only). */
  cardImage?: SanityImage;
  types: WorkTypeRef[];
};

export type SelectedWork = {
  _id: string;
  title: string;
  slug: string;
  kind?: string | null;
  cardImage: SanityImage;
  primaryType: WorkTypeRef | null;
  imageCount: number;
  filmCount: number;
};

export type HomeData = {
  home: {
    heroLine1: string;
    heroLine2: string;
    tagline?: string;
    boardLabels?: string[];
    heroImages: SanityImage[];
    aboutLabel?: string;
    aboutText: string;
    location?: string;
    timeZone?: string;
    portrait: SanityImage;
    aboutImages?: SanityImage[];
    profileFacts?: LabelValue[];
    selectedWorks: SelectedWork[];
  } | null;
  works: WorkListItem[];
  workTypes: WorkTypeRef[];
  settings: SiteSettings;
};

export type GalleryBlock =
  | {
      _key: string;
      _type: "imageBlock";
      layout?: string;
      caption?: string;
      image: SanityImage;
    }
  | {
      _key: string;
      _type: "videoBlock";
      layout?: string;
      caption?: string;
      video: Media;
    }
  | { _key: string; _type: "textBlock"; body: unknown[] }
  | { _key: string; _type: "pairBlock"; caption?: string; items: Media[] };

export type WorkPageData = {
  work: {
    _id: string;
    title: string;
    slug: string;
    client?: string;
    /** Labels `client` on the work page; default "client". */
    clientRole?: ClientRole | null;
    /** What was made ("Ad Campaign"); falls back to the categories. */
    kind?: string | null;
    year?: number;
    role?: string;
    summary?: string;
    externalLink?: string;
    isProduct?: boolean | null;
    productLinks?: ProductLink[] | null;
    types: WorkTypeRef[];
    cover: Media;
    gallery?: GalleryBlock[];
    credits?: LabelValue[];
    /** Hand-picked in Studio; left out of `others` by getWork. */
    related?: WorkListItem[] | null;
  } | null;
  others: WorkListItem[];
  settings: SiteSettings;
};
