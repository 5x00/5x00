import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { parseBody } from "next-sanity/webhook";
import { CONTENT_TAGS, type ContentTag } from "@/sanity/lib/fetch";

/**
 * Sanity publish webhook → cache refresh.
 *
 * Set up in sanity.io/manage → API → Webhooks:
 *   URL         https://<site>/api/revalidate
 *   Dataset     production; trigger on create, update, delete
 *   Filter      _type in ["work", "workType", "homePage", "siteSettings"]
 *   Projection  {_type}
 *   Secret      the value of SANITY_REVALIDATE_SECRET
 *
 * The request is rejected unless its signature matches that secret. The
 * changed document's type is its cache tag (sanityFetch); expiring it at once
 * means the next visit fetches fresh content instead of seeing stale data.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret)
    return NextResponse.json(
      { message: "SANITY_REVALIDATE_SECRET is not set" },
      { status: 500 },
    );

  const { isValidSignature, body } = await parseBody<{ _type?: string }>(
    req,
    secret,
  );
  if (!isValidSignature)
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });

  const tag = body?._type;
  if (!tag || !(CONTENT_TAGS as readonly string[]).includes(tag))
    return NextResponse.json(
      { message: `Not a content type: ${tag ?? "(none)"}` },
      { status: 400 },
    );

  revalidateTag(tag as ContentTag, { expire: 0 });
  return NextResponse.json({ revalidated: tag, now: Date.now() });
}
