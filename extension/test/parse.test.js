// The JavaScript parser must split every vector URL exactly as app/parser.py does.
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseUrl } from "../src/parse.js";
import { ctx, data } from "./context.js";

for (const v of data.vectors) {
    test(`parses ${v.url} like Python`, () => {
        assert.deepEqual(parseUrl(v.url, ctx.suffixes), v.parsed);
    });
}
