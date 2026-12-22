// Which pages the server is asked about, and how its answer joins the local rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isTrusted, needsServer, pageModel } from "../src/check.js";
import { ctx } from "./context.js";

test("the server is asked about hosts outside the allowlist, never about IP addresses", () => {
    assert.equal(needsServer("https://new-shop.example/", ctx), true);
    assert.equal(needsServer("https://zalora.com/sale", ctx), false); // allowlisted in the vectors' lists
    assert.equal(needsServer("http://1.2.3.4/login", ctx), false);
    assert.equal(needsServer("http://[::1]/", ctx), false);
});

test("a trusted domain covers its subdomains, not look-alikes", () => {
    assert.equal(isTrusted("congty.vn", ["congty.vn"], ctx.suffixes), true);
    assert.equal(isTrusted("mail.congty.vn", ["congty.vn"], ctx.suffixes), true);
    assert.equal(isTrusted("congty.vn.evil.xyz", ["congty.vn"], ctx.suffixes), false);
    assert.equal(isTrusted("fakecongty.vn", ["congty.vn"], ctx.suffixes), false);
    assert.equal(isTrusted("shop.com.vn", ["com.vn"], ctx.suffixes), false);
});

test("the server's reasons are added to the local ones, with their params", () => {
    const server = { reasons: [{ rule: "domain_age", points: 35, reason: "Domain was registered 3 days ago", params: { days: 3 } }] };
    const model = pageModel("http://new-shop.example/xacthuc/dang-nhap", ctx, { server });
    assert.deepEqual([model.status, model.level, model.score, model.serverChecked], ["ready", "dangerous", 65, true]);
    assert.deepEqual(model.reasons[0].params, { days: 3 });
    assert.equal(model.host, "new-shop.example");
});

test("without the server, the model says so", () => {
    const model = pageModel("https://new-shop.example/", ctx, { status: "offline" });
    assert.deepEqual([model.status, model.level, model.serverChecked], ["offline", "likely_safe", false]);
});
