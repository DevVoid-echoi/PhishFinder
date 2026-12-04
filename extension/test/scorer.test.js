// The score, level and reasons of every vector must match app/scorer.py, with the hand-written
// points and with the made-up learned model of the vectors file.
import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze, roundHalfEven, scoreToLevel } from "../src/scorer.js";
import { ctx, data } from "./context.js";

for (const v of data.vectors) {
    test(`scores ${v.url} like Python`, () => {
        const r = analyze(v.url, ctx, { weights: {} });
        assert.deepEqual([r.score, r.level], [v.score, v.level]);
        assert.deepEqual(r.reasons.map((x) => [x.rule, x.points, x.reason, ...(x.params ? [x.params] : [])]), v.reasons);
    });

    test(`scores ${v.url} with the learned model like Python`, () => {
        const r = analyze(v.url, { ...ctx, model: data.model });
        assert.deepEqual([r.score, r.level], v.weighted);
    });
}

test("a URL without a hostname gives an error, as in Python", () => {
    assert.deepEqual(analyze("http://", ctx), { url: "http://", error: "Could not extract a hostname from this URL" });
});

test("server findings are added to the score and sorted with the rules", () => {
    const age = { rule: "check_domain_age", points: 20, reason: "Domain registered 3 days ago" };
    const r = analyze("https://example.com", ctx, { weights: {}, extraReasons: [age] });
    assert.equal(r.score, 20);
    assert.deepEqual(r.reasons, [age]);
});

test("the blocklist can be skipped", () => {
    const r = analyze("http://evil.com/login", ctx, { useBlacklist: false, weights: {} });
    assert.equal(r.score, 20);
});

test("round() sends halves to the even number, as Python does", () => {
    assert.deepEqual([42.5, 43.5, 0.5, 1.5, 42.49, 42.51].map(roundHalfEven), [42, 44, 0, 2, 42, 43]);
});

test("levels use 60 and 30 by default", () => {
    assert.deepEqual([60, 59, 30, 29].map((s) => scoreToLevel(s)), ["dangerous", "suspicious", "suspicious", "likely_safe"]);
});
