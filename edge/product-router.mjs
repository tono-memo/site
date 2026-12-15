const ORIGIN = "https://tonomemo.com";
const PRODUCT_HOSTS = new Map([
  ["liubai.tonomemo.com", "liubai"],
  ["yingji.tonomemo.com", "yingji"],
]);
const PAGE = /^(\/(?:en\/)?)(?:(privacy|user-protocol|support)\/?)?$/;
const STATIC = /^\/(?:_astro\/[^/]+\.(?:js|css|woff2?|png|jpg|jpeg|svg|webp|avif)|favicon(?:-fig)?\.(?:svg|ico)|apple-touch-icon\.png|icon-(?:192|512|maskable-512)\.png|manifest\.webmanifest|robots\.txt)$/;

export function productOriginPath(path, slug) {
  const match = PAGE.exec(path);
  if (match) return match[1] + slug + "/" + (match[2] ? match[2] + "/" : "");
  if (path === "/en") return "/en/" + slug + "/";
  if (/^\/(?:en\/)?(?:(?:privacy|user-protocol|support)\/)?og\.png$/.test(path)) {
    return path.startsWith("/en/") ? "/en/" + slug + path.slice(3) : "/" + slug + path;
  }
  if (STATIC.test(path) || path.startsWith("/products/" + slug + "/")) return path;
  return null;
}

export function productHref(value, slug) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return value;
  const url = new URL(value, ORIGIN);
  const en = url.pathname.startsWith("/en/");
  const lead = en ? "/en/" : "/";
  const prefix = lead + slug;
  if (url.pathname === prefix || url.pathname.startsWith(prefix + "/")) {
    const path = lead + url.pathname.slice(prefix.length).replace(/^\//, "");
    if (PAGE.test(path)) return path + url.search + url.hash;
  }
  // Links intentionally leaving the product remain on the parent brand.
  return ORIGIN + url.pathname + url.search + url.hash;
}

function redirectAtProductHost(location, upstream, slug, visitor) {
  const target = new URL(location, upstream);
  if (target.origin !== ORIGIN) return null;
  const local = productHref(target.pathname + target.search + target.hash, slug);
  return new URL(local, visitor.origin).href;
}

export async function fetchProduct(request, fetchOrigin = fetch, makeRewriter = () => new HTMLRewriter()) {
  const visitor = new URL(request.url);
  const slug = PRODUCT_HOSTS.get(visitor.hostname);
  if (!slug) return new Response("Not found", { status: 404 });
  if (visitor.protocol === "http:") {
    visitor.protocol = "https:";
    return Response.redirect(visitor, 308);
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const alias = productHref(visitor.pathname + visitor.search, slug);
  if (alias.startsWith("/") && alias !== visitor.pathname + visitor.search) {
    return Response.redirect(new URL(alias, visitor.origin), 308);
  }
  let path = productOriginPath(visitor.pathname, slug);
  if (!path) return new Response("Not found", { status: 404 });
  if (path.endsWith("/") && !visitor.pathname.endsWith("/")) {
    visitor.pathname += "/";
    return Response.redirect(visitor, 308);
  }

  const upstream = new URL(path, ORIGIN);
  upstream.search = visitor.search;
  const headers = new Headers();
  for (const name of ["accept", "accept-language", "range", "if-modified-since", "if-none-match"]) {
    const value = request.headers.get(name);
    if (value && (!path.endsWith("/") || !name.startsWith("if-"))) headers.set(name, value);
  }
  let response;
  try {
    response = await fetchOrigin(upstream, { method: request.method, headers, redirect: "manual" });
  } catch (error) {
    console.error(JSON.stringify({ event: "product_origin_unavailable", product: slug, error: String(error) }));
    return new Response("Product temporarily unavailable", { status: 502 });
  }
  if (response.status >= 300 && response.status < 400 && response.headers.has("location")) {
    const target = redirectAtProductHost(response.headers.get("location"), upstream, slug, visitor);
    return target ? Response.redirect(target, response.status) : new Response("Invalid origin redirect", { status: 502 });
  }
  if (request.method === "HEAD" || !response.ok || !response.headers.get("content-type")?.includes("text/html")) return response;

  // Canonical, hreflang and metadata stay on the existing primary URLs.
  // Only navigational links change on the alias host; the main site is unmodified.
  return makeRewriter().on("a[href]", {
    element(el) {
      const href = el.getAttribute("href");
      const local = productHref(href, slug);
      if (local !== href) el.setAttribute("href", local);
    },
  }).transform(response);
}
export default { fetch: (request) => fetchProduct(request) };
