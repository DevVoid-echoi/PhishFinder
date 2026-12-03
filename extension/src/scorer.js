// Risk score and warning level that give the same result as app/scorer.py.
//
// Two modes:
// - no learned model: add the hand-written points
// - a learned model (data/weights.json): logistic regression on the fired rules, score = P(phishing)
import { ALL_CHECKS } from "./heuristics.js";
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
        if (result) findings.push({ rule, points: result[0], reason: result[1] });
    }
    // Popular (allowlisted) domains skip the lookalike checks on their own name only
    const result = checkLookalike(u, ctx.brands, !isAllowlisted(u.registered_domain, ctx.lists));
    if (result) findings.push({ rule: "check_lookalike", points: result[0], reason: result[1] });
    return findings;
}

// ctx: { suffixes, brands, lists, model }, loaded once (model: the learned weights, or null).
// weights: undefined uses ctx.model, {} forces the hand-written points.
// extraReasons: findings returned by the server (domain age, TLS), same shape as reasons.
export function analyze(rawUrl, ctx, { useBlacklist = true, weights, extraReasons = [] } = {}) {
    const u = parseUrl(rawUrl, ctx.suffixes);
    if (!u.hostname) return { url: rawUrl, error: "Could not extract a hostname from this URL" };
    const model = weights === undefined ? ctx.model : weights;

    const reasons = [...runRules(u, ctx), ...extraReasons];
    const hit = useBlacklist ? checkBlacklist(u, ctx.lists, ctx.suffixes) : null;
    let score, level;
    if (hit) {
        // Reported phishing: always dangerous, whatever the model says
        reasons.push({ rule: "check_blacklist", points: hit[0], reason: hit[1] });
        score = 100;
        level = "dangerous";
    } else if (model && Object.keys(model).length > 0) {
        score = weightedScore(model, new Set(reasons.map((r) => r.rule)));
        level = scoreToLevel(score, model.thresholds.red, model.thresholds.yellow);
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
