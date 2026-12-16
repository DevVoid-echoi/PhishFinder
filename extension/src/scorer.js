// Risk score and warning level that give the same result as app/scorer.py.
//
// Two modes:
// - no learned model: add the hand-written points
// - a learned model (data/weights.json): logistic regression on the fired rules, score = P(phishing),
//   which can only raise the level of the hand-written URL rules
import { ALL_CHECKS, toFinding } from "./heuristics.js";
import { checkBlacklist, isAllowlisted, isVerified } from "./lists.js";
import { checkLookalike } from "./lookalike.js";
import { parseUrl } from "./parse.js";

// Numerically stable: Math.exp never overflows, whatever the sign of z
export function sigmoid(z) {
    if (z >= 0) return 1 / (1 + Math.exp(-z));
    const e = Math.exp(z);
    return e / (1 + e);
}

// Python's round(): halves go to the even number (round(42.5) == 42), Math.round would give 43
export function roundHalfEven(x) {
    const floor = Math.floor(x);
    const rest = x - floor;
    if (rest !== 0.5) return rest < 0.5 ? floor : floor + 1;
    return floor % 2 === 0 ? floor : floor + 1;
}

export function weightedScore(model, rules) {
    let z = model.bias;
    for (const r of rules) z += model.weights[r] ?? 0;
    return roundHalfEven(100 * sigmoid(z));
}

const SEVERITY = { likely_safe: 0, suspicious: 1, dangerous: 2 };

// display_score in Python: the learned probability on the hand-written scale (0 with no sign,
// 30 at the yellow threshold, 60 at red), so the popup's meter reads the same in both modes
export function displayScore(p, base, red, yellow) {
    if (p <= base) return 0;
    if (p < yellow) return Math.min(29, roundHalfEven((30 * (p - base)) / Math.max(yellow - base, 1)));
    if (p < red) return Math.min(59, roundHalfEven(30 + (30 * (p - yellow)) / Math.max(red - yellow, 1)));
    return roundHalfEven(60 + (40 * (p - red)) / Math.max(100 - red, 1));
}

export function scoreToLevel(score, red = 60, yellow = 30) {
    if (score >= red) return "dangerous";
    if (score >= yellow) return "suspicious";
    return "likely_safe";
}

// The heuristic rules (not the blacklist) and their findings
export function runRules(u, ctx) {
    if (isVerified(u.registered_domain, ctx.lists)) return [];
    const findings = [];
    for (const [rule, check] of ALL_CHECKS) {
        const result = check(u);
        if (result) findings.push(toFinding(rule, result));
    }
    // Popular (allowlisted) domains skip the lookalike checks on their own name only
    const result = checkLookalike(u, ctx.brands, !isAllowlisted(u.registered_domain, ctx.lists));
    if (result) findings.push(toFinding("check_lookalike", result));
    return findings;
}

// ctx: { suffixes, brands, lists, model }, loaded once (model: the learned weights, or null).
// weights: undefined uses ctx.model, {} forces the hand-written points.
// extraReasons: findings returned by the server (domain age, TLS), same shape as reasons.
export function analyze(rawUrl, ctx, { useBlacklist = true, weights, extraReasons = [] } = {}) {
    const u = parseUrl(rawUrl, ctx.suffixes);
    if (!u.hostname) return { url: rawUrl, error: "Could not extract a hostname from this URL" };
    const model = weights === undefined ? ctx.model : weights;

    const local = runRules(u, ctx);
    const reasons = [...local, ...extraReasons];
    const hit = useBlacklist ? checkBlacklist(u, ctx.lists, ctx.suffixes) : null;
    let score, level;
    if (hit) {
        // Reported phishing: always dangerous, whatever the model says
        reasons.push({ rule: "check_blacklist", points: hit[0], reason: hit[1] });
        score = 100;
        level = "dangerous";
    } else if (model && Object.keys(model).length > 0) {
        // The learned weights can only raise the level the URL rules give with their hand-written
        // points: those rules were checked on Vietnamese phishing, the weights were learned on feeds
        const hand = Math.min(local.reduce((sum, r) => sum + r.points, 0), 100);
        const raw = weightedScore(model, new Set(reasons.map((r) => r.rule)));
        level = scoreToLevel(raw, model.thresholds.red, model.thresholds.yellow);
        score = displayScore(raw, weightedScore(model, new Set()), model.thresholds.red, model.thresholds.yellow);
        if (SEVERITY[scoreToLevel(hand)] > SEVERITY[level]) {
            score = Math.max(score, hand);
            level = scoreToLevel(hand);
        }
    } else {
        score = Math.min(reasons.reduce((sum, r) => sum + r.points, 0), 100);
        level = scoreToLevel(score);
    }

    return {
        url: rawUrl,
        domain: u.registered_domain,
        score,
        level,
        // A stable sort, as Python's sorted(): equal points keep their order
        reasons: reasons.sort((a, b) => b.points - a.points),
    };
}
