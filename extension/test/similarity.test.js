// similarity() must return exactly difflib's ratio (values computed with Python).
import assert from "node:assert/strict";
import { test } from "node:test";
import { similarity } from "../src/similarity.js";

const CASES = [
    ["vietcornbank", "vietcombank", 0.8695652173913043],
    ["vietcomb4nk", "vietcombank", 0.9090909090909091],
    // The longest block "bcd" is taken first, so M = 3
    ["abcd", "bcda", 0.75],
    ["", "", 1.0],
    ["shopee", "sh0pee", 0.8333333333333334],
    ["techcombank", "vietcombank", 0.7272727272727273],
];

for (const [a, b, want] of CASES) {
    test(`similarity of '${a}' and '${b}' is ${want}, as in difflib`, () => {
        assert.equal(similarity(a, b), want);
    });
}
