# Tono Site

> Tono 官方站点

## 预览

🔗 https://tonomemo.com

## 页面

| 路径 | 说明 |
|------|------|
| `/` | 首页 |
| `/liubai` | 留白 · 产品页 |
| `/liubai/user-protocol` | 留白 · 用户协议 |
| `/liubai/privacy` | 留白 · 隐私政策 |
| `/liubai/support` | 留白 · 支持与常见问题 |

## 技术栈

- [Astro](https://astro.build/) — 静态站点生成
- GitHub Actions — 自动部署至 GitHub Pages

## 开发

```bash
pnpm install
pnpm dev        # http://localhost:4327
pnpm build      # 输出到 ./dist
pnpm preview    # 预览构建产物
```

## 部署

推送到 `main` 分支后自动通过 GitHub Actions 构建并部署到 GitHub Pages。

## Product folders and domain aliases

Product content lives in `src/content/products/<slug>/product.yaml` and `src/content/products/<slug>/legal/<locale>/`.
Public screenshots use the matching `public/products/<slug>/` folder. There is one Astro project and a single build.
Run `pnpm dev` at port 4327 (stop an existing preview bound to that port first).
Liubai: `/liubai/`, `/liubai/privacy/`, `/liubai/user-protocol/`, and `/en/liubai/…`.

The optional `edge/product-router.mjs` Worker is separate from the GitHub Pages deployment. Bind an exact
product hostname as a Cloudflare Worker Custom Domain only after validating the origin. No apex route, wildcard,
or change to the current DNS records is required. The Worker maps clean URLs to the live site's existing
product paths; older main-site paths continue to work. Canonicals stay on main-site paths to avoid duplicate indexing.
Set the Worker compatibility date at deployment and enable observability. Test routing with
`node --test scripts/test-product-router.mjs`. The Worker is not deployed by pushing the GitHub Pages workflow.

## License

© 2026 Tono. All rights reserved.
