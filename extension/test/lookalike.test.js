// Brand impersonation checks must give the same points and reason as app/lookalike.py.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkLookalike } from "../src/lookalike.js";
import { ctx, data } from "./context.js";

for (const v of data.vectors) {
    test(`checks ${v.url} for look-alikes like Python`, () => {
        assert.deepEqual(checkLookalike(v.parsed, ctx.brands), v.lookalike);
    });
}
