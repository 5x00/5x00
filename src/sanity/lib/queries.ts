import { defineQuery } from "next-sanity";

// Plan §3.3. Every query is fetched through sanityFetch with the tags of the
// document types it reads.

/** Image with the asset fields next-sanity/image needs (url + lqip). */
const IMAGE = /* groq */ `{
  ...,
  asset->{ _id, url, metadata { lqip, dimensions } }
}`;

const MEDIA = /* groq */ `{
  kind,
  autoplayLoop,
  image ${IMAGE},
  poster ${IMAGE},
  "muxPlaybackId": muxVideo.asset->playbackId,
  "videoUrl": videoFile.asset->url
}`;

const TYPE = /* groq */ `{ _id, title, "slug": slug.current }`;

/**
 * Category (filter order), then the work's own order number, then by name.
 * Works without a number come after the numbered ones.
 */
const WORK_ORDER = /* groq */ `
  coalesce(workTypes[0]->order, 9999) asc,
  coalesce(order, 9999) asc,
  lower(title) asc
`;

/** Tile on the work page (Related Works, Other Works). */
const WORK_TILE = /* groq */ `{
  _id, title, "slug": slug.current,
  thumbnail ${IMAGE},
  "types": workTypes[]->${TYPE}
}`;

const SITE_SETTINGS = /* groq */ `*[_id == "siteSettings"][0]{
  email, instagramUrl, linkedinUrl, showreelUrl, portfolioUrl, footerHeadline,
  seo { title, description, ogImage ${IMAGE} }
}`;

export const HOME_QUERY = defineQuery(`{
  "home": *[_id == "homePage"][0]{
    heroLine1, heroLine2, tagline, boardLabels,
    heroImages[] ${IMAGE},
    aboutLabel, aboutText, location, timeZone,
    portrait ${IMAGE},
    aboutImages[] ${IMAGE},
    profileFacts[]{ label, value },
    // R4: six selected works (the schema enforces it; slice for safety).
    selectedWorks[0...6]->{
      _id, title, "slug": slug.current, kind, year,
      cardImage ${IMAGE},
      "primaryType": workTypes[0]->${TYPE}
    }
  },
  // Grouped by primary category in filter order (Motion, Image, ...).
  "works": *[_type == "work" && defined(slug.current)]
    | order(${WORK_ORDER}){
    _id, title, "slug": slug.current, kind, year,
    thumbnail ${IMAGE},
    cardImage ${IMAGE},
    "types": workTypes[]->${TYPE}
  },
  "settings": ${SITE_SETTINGS}
}`);

export const WORK_QUERY = defineQuery(`{
  "work": *[_type == "work" && slug.current == $slug][0]{
    _id, title, "slug": slug.current, client, clientRole, kind, year, role, summary,
    externalLink, isProduct,
    productLinks[defined(url)]{ _key, label, url },
    "types": workTypes[]->${TYPE},
    cover ${MEDIA},
    gallery[]{
      _key, _type, layout, caption,
      _type == "imageBlock" => { image ${IMAGE} },
      _type == "videoBlock" => { video ${MEDIA} },
      _type == "textBlock" => { body },
      _type == "pairBlock" => { items[] ${MEDIA} }
    },
    credits[]{ label, value },
    "related": relatedWorks[defined(@->slug.current)]->${WORK_TILE}
  },
  "others": *[_type == "work" && slug.current != $slug
    && defined(slug.current)] | order(${WORK_ORDER})${WORK_TILE},
  "settings": ${SITE_SETTINGS}
}`);

/** Sitemap: every work's slug and last edit. */
export const SITEMAP_QUERY = defineQuery(`{
  "home": *[_id == "homePage"][0]._updatedAt,
  "works": *[_type == "work" && defined(slug.current)] | order(${WORK_ORDER}){
    "slug": slug.current, _updatedAt
  }
}`);

export const WORK_SLUGS_QUERY = defineQuery(
  `*[_type == "work" && defined(slug.current)].slug.current`,
);
