// The JavaScript parser must split every vector URL exactly as app/parser.py does.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { parseUrl } from "../src/parse.js";
import { loadSuffixList } from "../src/psl.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf-8");
const vectors = JSON.parse(read("./vectors.json"));
const suffixes = loadSuffixList(read("../../data/public_suffix_list.dat"));

for (const v of vectors) {
    test(`parses ${v.url} like Python`, () => {
        assert.deepEqual(parseUrl(v.url, suffixes), v.parsed);
    });
}
