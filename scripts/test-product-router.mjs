import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchProduct, productHref, productOriginPath as map } from "../edge/product-router.mjs";
const host = "https://liubai.tonomemo.com";
test("routes and locales go to the same product", () => {
 for (const [input, output] of [["/","/liubai/"],["/en/","/en/liubai/"],["/privacy/","/liubai/privacy/"],["/en/privacy/","/en/liubai/privacy/"],["/user-protocol/","/liubai/user-protocol/"],["/support/","/liubai/support/"],["/en/og.png","/en/liubai/og.png"],["/_astro/index.js","/_astro/index.js"],["/products/liubai/home.webp","/products/liubai/home.webp"]]) assert.equal(map(input,"liubai"),output);
 for (const x of ["/other/","/products/other/home.webp","/_astro/foo.js.map"]) assert.equal(map(x,"liubai"),null);
});
test("product links and locale navigation stay on the alias", () => {
 assert.equal(productHref("/en/liubai/privacy/?show=1#section","liubai"),"/en/privacy/?show=1#section");
 assert.equal(productHref("/liubai/","liubai"),"/");
 assert.equal(productHref("/","liubai"),"https://tonomemo.com/");
 assert.equal(productHref("https://apps.apple.com/app/1","liubai"),"https://apps.apple.com/app/1");
});
test("dispatch, alias normalization, escape paths and methods", async () => {
 const never = () => { throw Error("unexpected origin access"); };
 assert.equal((await fetchProduct(new Request("https://other.tonomemo.com/privacy/"),never)).status,404);
 assert.equal((await fetchProduct(new Request(host+"/privacy/",{method:"POST"}),never)).status,405);
 assert.equal((await fetchProduct(new Request(host+"/privacy"),never)).headers.get("location"),host+"/privacy/");
 assert.equal((await fetchProduct(new Request(host+"/en/liubai/privacy/?x=1"),never)).headers.get("location"),host+"/en/privacy/?x=1");
 const response = await fetchProduct(new Request(host+"/privacy/?x=1",{headers:{cookie:"must-not-cross"}}),async (url,req)=>{
    assert.equal(url.href,"https://tonomemo.com/liubai/privacy/?x=1");
    assert.equal(req.headers.has("cookie"),false);
    return new Response("<h1>Privacy</h1>",{headers:{"content-type":"text/html"}});
 },()=>({ on(selector, handler){
    assert.equal(selector,"a[href]");
    const el={getAttribute:()=>"/en/liubai/privacy/",setAttribute(k,v){assert.equal(k,"href");assert.equal(v,"/en/privacy/")}};
    handler.element(el);
    return this;
 },transform(r){return r;}}));
 assert.equal(await response.text(),"<h1>Privacy</h1>");
});

test("YingJi cannot resolve another product's documents", async () => {
 const domain = "https://yingji.tonomemo.com";
 const privacy = await fetchProduct(new Request(domain + "/privacy/", { method: "HEAD" }), async (url) => {
   assert.equal(url.href, "https://tonomemo.com/yingji/privacy/");
   return new Response(null, { status: 200 });
 });
 assert.equal(privacy.status, 200);
 const other = await fetchProduct(new Request(domain + "/liubai/privacy/"), () => { throw Error("cross-product access"); });
 assert.equal(other.status, 404);
});

test("HTTP upgrades the product URL without dropping path or query", async () => {
 const result = await fetchProduct(new Request("http://liubai.tonomemo.com/privacy/?source=app"), () => {throw Error("HTTPS redirect must happen before origin fetch");});
 assert.equal(result.status, 308);
 assert.equal(result.headers.get("location"), "https://liubai.tonomemo.com/privacy/?source=app");
});
