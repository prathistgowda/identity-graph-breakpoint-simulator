import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, PRESETS, simulate, buildReport, normalizeConfig } from "../src/engine.js";

test("clean identity resolves to one Maya profile with no duplicate sends", () => {
  const r = simulate(PRESETS.cleanIdentity.config);
  assert.equal(r.metrics.mayaProfileCount, 1);
  assert.equal(r.metrics.wrongMerge, false);
  assert.equal(r.metrics.duplicateSends, 0);
  assert.equal(r.metrics.cjaInflation, 1);
  assert.ok(r.readinessScore >= 85);
});

test("anonymous-to-known without login link splits intent from CRM", () => {
  const r = simulate(PRESETS.anonymousToKnown.config);
  assert.equal(r.metrics.splitProfile, true);
  assert.ok(r.metrics.mayaProfileCount >= 2);
  assert.ok(r.findings.some((f) => f.id === "split-anonymous"));
});

test("shared device without guard wrong-merges two CRM identities", () => {
  const r = simulate(PRESETS.sharedDeviceWrongMerge.config);
  assert.equal(r.metrics.wrongMerge, true);
  assert.match(r.verdict, /HOLD/);
  assert.ok(r.fragmentsAfter.some((f) => f.status === "wrong-merge"));
});

test("shared-device guard prevents the wrong merge", () => {
  const r = simulate({ ...DEFAULT_CONFIG, sharedDevice: true, sharedDeviceGuard: true });
  assert.equal(r.metrics.wrongMerge, false);
  assert.equal(r.metrics.truePersons, 2);
});

test("email hash mismatch creates a separate mobile fragment; normalization repairs it", () => {
  const bad = simulate(PRESETS.emailHashMismatch.config);
  assert.ok(bad.metrics.mayaProfileCount >= 2);
  assert.ok(bad.findings.some((f) => f.id === "email-hash-mismatch"));
  const fixed = simulate({ ...PRESETS.emailHashMismatch.config, emailHashNormalization: true });
  assert.equal(fixed.metrics.mayaProfileCount, 1);
});

test("recycled unverified phone bridges strangers; verification blocks it", () => {
  assert.equal(simulate(PRESETS.phoneRecycled.config).metrics.wrongMerge, true);
  assert.equal(simulate({ ...PRESETS.phoneRecycled.config, phoneVerified: true }).metrics.wrongMerge, false);
});

test("consent on wrong fragment with idSpecific scope is a suppression miss", () => {
  const r = simulate(PRESETS.consentWrongFragment.config);
  assert.equal(r.metrics.suppressionMisses, 1);
  assert.match(r.verdict, /HOLD/);
  const gated = simulate({ ...PRESETS.consentWrongFragment.config, consentScope: "profile", consentGateChecksAllFragments: true, suppressionIdentityChecked: true });
  assert.equal(gated.metrics.suppressionMisses, 0);
});

test("merge policy stale winner is distinct from graph linking", () => {
  const r = simulate(PRESETS.mergePolicyStaleWinner.config);
  assert.equal(r.metrics.mayaProfileCount, 1);
  assert.equal(r.metrics.wrongMerge, false);
  assert.equal(r.metrics.staleWinner, true);
  const timestamp = simulate({ ...PRESETS.mergePolicyStaleWinner.config, mergePolicy: "timestamp" });
  assert.equal(timestamp.metrics.staleWinner, false);
});

test("three profiles multiply AJO qualification, caps, and CJA persons", () => {
  const r = simulate(PRESETS.threeProfiles.config);
  assert.equal(r.metrics.mayaProfileCount, 3);
  assert.equal(r.metrics.ajoQualifications, 3);
  assert.equal(r.metrics.capMultiplier, 3);
  assert.equal(r.metrics.effectiveCap, r.config.capLimit * 3);
  assert.equal(r.metrics.cjaInflation, 3);
  assert.ok(r.metrics.duplicateSends >= 2);
});

test("deterministic output, report, and config normalization", () => {
  const a = simulate(PRESETS.threeProfiles.config);
  const b = simulate(PRESETS.threeProfiles.config);
  assert.deepEqual(a.metrics, b.metrics);
  assert.match(buildReport(a), /Identity Graph Breakpoint Simulator/);
  assert.match(buildReport(a), /Synthetic educational model/);
  assert.equal(normalizeConfig({ linkingRule: "bogus" }).linkingRule, DEFAULT_CONFIG.linkingRule);
  assert.equal(Object.keys(PRESETS).length, 8);
});
