// Python's "idna" codec (encodings/idna.py, IDNA 2003) for one label: label.encode("ascii").decode("idna").
// app/lookalike.py uses it to read punycode labels. It is stricter than the punycode package: a label
// only decodes if encoding the result again gives the same label, after nameprep (RFC 3491).
// Without that check, an invalid label such as xn--80ak6aa92evietcombank decodes to Cyrillic noise
// and hides the brand name that Python still sees.
import { decode, encode } from "punycode/punycode.es6.js";
import { CASE_FOLD, LEFT_TO_RIGHT, MAPPED_TO_NOTHING, NEW_DECOMPOSABLE, PROHIBITED, RAND_AL } from "./stringprep.js";

const ACE_PREFIX = "xn--";

// Binary search in sorted [first, last] ranges
function inRanges(ch, table) {
    const code = ch.codePointAt(0);
    let lo = 0, hi = table.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (code < table[mid][0]) hi = mid - 1;
        else if (code > table[mid][1]) lo = mid + 1;
        else return true;
    }
    return false;
}

const isAscii = (s) => !/[^\x00-\x7f]/.test(s);

// NFKC with Unicode 3.2 data, as Python's ucd_3_2_0: a character added since then is not decomposed
// (combining marks are still reordered, as CPython does). Those that would be decomposed today stay
// as they are and split the text into parts normalized apart
function nfkc32(s) {
    let out = "", part = "";
    for (const ch of s) {
        if (inRanges(ch, NEW_DECOMPOSABLE)) {
            out += part.normalize("NFKC") + ch;
            part = "";
        } else {
            part += ch;
        }
    }
    return out + part.normalize("NFKC");
}

// stringprep.map_table_b3: case folding of Unicode 3.2, from the table (never toLowerCase(), which
// follows the browser's newer Unicode)
const mapB3 = (ch) => CASE_FOLD[ch.codePointAt(0)] ?? ch;

// stringprep.map_table_b2: case folding with NFKC
function mapB2(ch) {
    const al = mapB3(ch);
    const b = nfkc32(al);
    const c = nfkc32(Array.from(b, mapB3).join(""));
    return b !== c ? c : al;
}

// encodings.idna.nameprep; throws on a prohibited character or a bidi violation
function nameprep(label) {
    let mapped = "";
    for (const ch of label) {
        if (!inRanges(ch, MAPPED_TO_NOTHING)) mapped += mapB2(ch);
    }
    const chars = Array.from(nfkc32(mapped));
    if (chars.some((ch) => inRanges(ch, PROHIBITED))) throw new Error("invalid character");
    // Right-to-left text must not mix with left-to-right letters, and must start and end right-to-left
    const randAl = chars.map((ch) => inRanges(ch, RAND_AL));
    if (randAl.some(Boolean)) {
        if (chars.some((ch) => inRanges(ch, LEFT_TO_RIGHT))) throw new Error("bidi requirement 2");
        if (!randAl[0] || !randAl.at(-1)) throw new Error("bidi requirement 3");
    }
    return chars.join("");
}

// Python counts the bytes of an ASCII label, which is the same as its characters
function checkedLength(label) {
    if (label.length > 0 && label.length < 64) return label;
    throw new Error(label.length === 0 ? "label empty" : "label too long");
}

// encodings.idna.ToASCII
function toAscii(label) {
    if (isAscii(label)) return checkedLength(label);
    label = nameprep(label);
    if (isAscii(label)) return checkedLength(label);
    if (label.toLowerCase().startsWith(ACE_PREFIX)) throw new Error("label starts with ACE prefix");
    const ascii = ACE_PREFIX + encode(label);
    if (ascii.length < 64) return ascii;
    throw new Error("label too long");
}

// encodings.idna.ToUnicode for an ASCII label without dots; throws where Python raises UnicodeError
export function toUnicodeLabel(label) {
    if (label.length > 1024) throw new Error("label way too long");
    if (!label.toLowerCase().startsWith(ACE_PREFIX)) return label;
    const result = decode(label.slice(ACE_PREFIX.length));
    if (label.toLowerCase() !== toAscii(result)) throw new Error("IDNA does not round-trip");
    return result;
}

// hostname.encode("idna") in app/parser.py: each label through ToASCII; when Python raises, the
// parser keeps the hostname as it was, and so does this function
export function encodeHostname(hostname) {
    if (isAscii(hostname)) return hostname;
    const labels = hostname.split(/[.。．｡]/);
    let trailingDot = "";
    if (labels.length > 0 && !labels.at(-1)) {
        labels.pop();
        trailingDot = ".";
    }
    try {
        return labels.map(toAscii).join(".") + trailingDot;
    } catch {
        return hostname;
    }
}
