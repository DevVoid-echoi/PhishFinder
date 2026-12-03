// difflib.SequenceMatcher(None, a, b).ratio(), as app/lookalike.py uses it.
// Without autojunk: difflib only drops frequent characters when b has 200 characters or more,
// and b is always a brand name here.

// find_longest_match: the longest block a[i:i+k] == b[j:j+k] inside the given ranges,
// the earliest one in a (then in b) when several are as long
function longestMatch(a, b2j, alo, ahi, blo, bhi) {
    let besti = alo, bestj = blo, bestsize = 0;
    // j2len.get(j): length of the match ending at a[i - 1] and b[j]
    let j2len = new Map();
    for (let i = alo; i < ahi; i++) {
        const newj2len = new Map();
        for (const j of b2j.get(a[i]) ?? []) {
            if (j < blo) continue;
            if (j >= bhi) break;
            const k = (j2len.get(j - 1) ?? 0) + 1;
            newj2len.set(j, k);
            if (k > bestsize) {
                besti = i - k + 1;
                bestj = j - k + 1;
                bestsize = k;
            }
        }
        j2len = newj2len;
    }
    return [besti, bestj, bestsize];
}

// 2 * M / (len(a) + len(b)), where M is the total size of the matching blocks
export function similarity(a, b) {
    // Characters, not UTF-16 units, as Python indexes strings
    a = Array.from(a);
    b = Array.from(b);
    // Positions of each character in b, in increasing order
    const b2j = new Map();
    b.forEach((ch, j) => {
        if (!b2j.has(ch)) b2j.set(ch, []);
        b2j.get(ch).push(j);
    });
    // get_matching_blocks: take the longest match, then look left and right of it
    let matches = 0;
    const queue = [[0, a.length, 0, b.length]];
    while (queue.length > 0) {
        const [alo, ahi, blo, bhi] = queue.pop();
        const [i, j, k] = longestMatch(a, b2j, alo, ahi, blo, bhi);
        if (k === 0) continue;
        matches += k;
        if (alo < i && blo < j) queue.push([alo, i, blo, j]);
        if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
    }
    const total = a.length + b.length;
    return total === 0 ? 1 : (2 * matches) / total;
}
