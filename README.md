# Tono Site

The official website for Tono, an independent product brand. A single [Astro](https://astro.build/) project serves the brand homepage, product pages, privacy policies, terms, and support pages.

## Live sites

| Site | Production links | Local path |
| --- | --- | --- |
| Tono | [Home](https://tonomemo.com/) · [English](https://tonomemo.com/en/) | `/`, `/en/` |
| LiuBai | [Home](https://liubai.tonomemo.com/) · [Privacy](https://liubai.tonomemo.com/privacy/) · [Terms](https://liubai.tonomemo.com/user-protocol/) · [Support](https://liubai.tonomemo.com/support/) | `/liubai/` |
| YingJi | [Home](https://yingji.tonomemo.com/) · [Privacy](https://yingji.tonomemo.com/privacy/) · [Terms](https://yingji.tonomemo.com/user-protocol/) · [Support](https://yingji.tonomemo.com/support/) | `/yingji/` |

On product subdomains, English pages use the `/en/` prefix, for example `/en/privacy/`. Existing product URLs on the main site, such as `/liubai/privacy/`, still serve the same content.

## Local development

```bash
pnpm install --frozen-lockfile
pnpm dev       # http://localhost:4327
pnpm check     # Type checks
pnpm test      # Build, HTML, and link checks
node --test scripts/test-product-router.mjs
```

All sites run on one local port. Open `/liubai/privacy/` or `/yingji/user-protocol/` for the corresponding documents; no local subdomains are needed.

## Project layout

- `src/content/products/<slug>/product.yaml`: product information and localized copy.
- `src/content/products/<slug>/legal/<locale>/`: product privacy policy, terms, and support content.
- `public/products/<slug>/`: public product images and illustrations.
- `edge/product-router.mjs`: maps product subdomains to paths on the main site.

## Deployment

A push to `main` runs type, build, link, routing, and Lighthouse checks before GitHub Pages deploys the site. The Cloudflare Worker is deployed separately.

Each product subdomain is bound as an exact Cloudflare Worker custom domain. HTTP requests to those hosts receive a `308` redirect that preserves the path and query. The main-site product paths remain the canonical URLs.

To add a product, register it in the catalog and add its own documents and assets. Verify the product paths on the live main site before binding and testing the new subdomain. No wildcard or change to the main site's DNS is required.

## License

[MIT](LICENSE)
