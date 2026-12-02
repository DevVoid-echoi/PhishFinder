// What the tests load once: the shared data files and the vectors written by scripts/export_vectors.py
import { readFileSync } from "node:fs";
import { loadLists } from "../src/lists.js";
import { loadBrands } from "../src/lookalike.js";
import { loadSuffixList } from "../src/psl.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf-8");

export const data = JSON.parse(read("./vectors.json"));

// The same small lists as the vectors, and no learned model unless a test passes one
export const ctx = {
    suffixes: loadSuffixList(read("../../data/public_suffix_list.dat")),
    brands: loadBrands(read("../../data/brands.json")),
    lists: loadLists(data.lists),
    model: null,
};
