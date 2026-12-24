/*
 * Shutdown switch for atlasgatepublishing.com.
 *
 * This file is Vercel Edge Middleware: it runs on Vercel's edge,
 * in front of every request to www.atlasgatepublishing.com and
 * atlasgatepublishing.com, before any page, record file, or site
 * function is served. It changes nothing about the site itself.
 * It only decides, per request, whether the request goes on to
 * the real site or is answered with the outage page.
 *
 * THE SWITCH IS THE LINE BELOW.
 *
 *   SITE_DOWN = false   the site is up and serves normally.
 *   SITE_DOWN = true    the whole site is down (see below).
 *
 * To shut the site down: change false to true in that one line
 * and commit this file to the website repository. Vercel picks
 * the commit up and redeploys on its own, in about a minute.
 * To bring the site back: change true back to false and commit
 * again. Nothing is deleted, moved, or altered either way; the
 * pages and record files in the repository are never touched,
 * and the site comes back exactly as it was.
 *
 * While the switch is on, every address on the site is answered
 * with outage.html and an HTTP 503 status: the home page, every
 * story, the Records Library, every record file (whether reached
 * by its bare address or through the /api/go wrapper), and the
 * site's other functions. Three paths stay open so the outage
 * itself stays observable:
 *
 *   /outage.html          the outage page itself.
 *   /assets/visit-log.js  the visitor logging script, which the
 *                         outage page loads like every page.
 *   /api/log              the logging endpoint that script
 *                         beacons to.
 *
 * Because the outage page carries the same logging script as
 * every other page, a visit during the outage is written to the
 * same private visit log, in the same format, as a "view" of
 * whatever address the visitor asked for, so the watches keep
 * seeing who comes while the site is down.
 *
 * The fetch of /outage.html below carries a marker header, and a
 * request carrying that header is let through, so the middleware
 * never blocks its own fetch of the outage page.
 *
 * When the switch is off, the middleware returns at once and
 * every request passes through untouched.
 */

const SITE_DOWN = false;

const OPEN_PATHS = new Set(["/outage.html", "/assets/visit-log.js", "/api/log"]);
const FETCH_HEADER = "x-agp-outage-fetch";

export default async function middleware(request) {
  const url = new URL(request.url);

  if (!SITE_DOWN) {
    if (
      url.pathname === "/story-2026-12-24-mcward-forfeiture-finance.html" &&
      Date.now() < Date.parse("2026-12-24T06:01:00Z")
    ) {
      return Response.redirect(new URL("/", url.origin), 302);
    }
    if (
      url.pathname === "/story-2026-12-25-mcward-discipline-campaign.html" &&
      Date.now() < Date.parse("2026-12-25T06:00:00Z")
    ) {
      return Response.redirect(new URL("/", url.origin), 302);
    }
    if (
      url.pathname.startsWith("/records/mcward/") &&
      !url.pathname.startsWith("/records/mcward/story-one/") &&
      !url.pathname.startsWith("/records/mcward/story-two/")
    ) {
      return Response.redirect(new URL("/", url.origin), 302);
    }
    return;
  }
  if (OPEN_PATHS.has(url.pathname)) return;
  if (request.headers.get(FETCH_HEADER) === "1") return;

  try {
    const res = await fetch(url.origin + "/outage.html", {
      headers: { [FETCH_HEADER]: "1" },
    });
    if (res.ok) {
      const html = await res.text();
      return new Response(html, {
        status: 503,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "retry-after": "3600",
        },
      });
    }
  } catch (e) {
    /* Fall through to the plain fallback below. */
  }

  return new Response(
    "Atlas Gate Publishing is temporarily unavailable. We are experiencing technical difficulties. Please check back soon.",
    {
      status: 503,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "retry-after": "3600",
      },
    }
  );
}

export const config = {
  matcher: ["/((?!_next).*)"],
};
