/**
 * Identity Graph Breakpoint Simulator — deterministic simulation engine.
 *
 * Educational, synthetic model of Adobe Experience Platform identity
 * resolution failure modes. It does not connect to Adobe Experience
 * Platform, does not use customer/client data, and does not reproduce
 * Adobe's internal identity-graph or Real-Time Customer Profile merge
 * semantics. Guardrails labelled "synthetic" are design assumptions to
 * verify against current Adobe Experience League documentation and the
 * org's actual identity, merge-policy, consent, and activation design.
 *
 * Core distinction modelled throughout:
 *  - Identity graph linking decides which identity values are connected.
 *  - Merge policy decides which fragment attributes win in the profile.
 * A correct graph can still surface a stale attribute, and a correct
 * merge policy cannot repair a wrong merge or a split profile.
 */

export const DEFAULT_CONFIG = Object.freeze({
  // Identity signals
  anonymousBrowsing: true,
  loginLinksEcid: true,
  sharedDevice: false,
  sharedDeviceGuard: true,
  emailClickIdentity: "crm", // crm | email-hash | none
  emailHashMatches: true,
  emailHashNormalization: true,
  phoneRecycled: false,
  phoneVerified: true,
  loyaltyLinked: true,
  callCenterPhoneUpdate: false,
  // Consent identity scope
  consentScope: "profile", // profile | idSpecific
  consentOnWrongFragment: false,
  consentGateChecksAllFragments: true,
  // Graph + profile design
  namespacePriority: "crm-first", // crm-first | email-first | ecid-first
  linkingRule: "deterministic-known", // deterministic-known | device-only | aggressive-shared
  mergePolicy: "timestamp", // timestamp | dataset-priority
  staleFragment: false,
  staleSourceWins: false,
  // Downstream activation + measurement
  ajoAudienceIdentity: "crm", // crm | ecid | any-fragment
  cjaPersonKey: "crm", // crm | ecid | profile-fragment
  suppressionIdentityChecked: true,
  capScope: "person", // person | profile
  capLimit: 3,
});

export const PRESETS = Object.freeze({
  cleanIdentity: {
    label: "Clean identity",
    description: "Anonymous browsing logs in, known identities agree, consent and caps resolve to one person.",
    config: { ...DEFAULT_CONFIG },
  },
  anonymousToKnown: {
    label: "Anonymous-to-known",
    description: "Maya browses anonymously, then logs in — but the login event does not carry/link the ECID, so intent stays on a device fragment.",
    config: { ...DEFAULT_CONFIG, loginLinksEcid: false, ajoAudienceIdentity: "any-fragment", capScope: "profile", cjaPersonKey: "profile-fragment" },
  },
  sharedDeviceWrongMerge: {
    label: "Shared device wrong merge",
    description: "Maya and her partner both log in on a family tablet; one ECID bridges two CRM identities into a wrong merge.",
    config: { ...DEFAULT_CONFIG, sharedDevice: true, sharedDeviceGuard: false, linkingRule: "aggressive-shared", capScope: "profile", cjaPersonKey: "profile-fragment" },
  },
  emailHashMismatch: {
    label: "Email hash mismatch",
    description: "Email click carries an un-normalized email hash that does not match the CRM hash, creating a separate mobile fragment.",
    config: { ...DEFAULT_CONFIG, emailClickIdentity: "email-hash", emailHashMatches: false, emailHashNormalization: false, ajoAudienceIdentity: "any-fragment", capScope: "profile", cjaPersonKey: "profile-fragment" },
  },
  phoneRecycled: {
    label: "Phone recycled",
    description: "Maya's old phone number is recycled to a new owner; an unverified phone identity bridges two people.",
    config: { ...DEFAULT_CONFIG, phoneRecycled: true, phoneVerified: false, consentOnWrongFragment: true, consentGateChecksAllFragments: false },
  },
  consentWrongFragment: {
    label: "Consent on wrong fragment",
    description: "Maya opts out on an email-hash fragment with idSpecific scope, while AJO activates the CRM fragment without checking every fragment.",
    config: { ...DEFAULT_CONFIG, emailClickIdentity: "email-hash", emailHashMatches: false, emailHashNormalization: false, consentScope: "idSpecific", consentOnWrongFragment: true, consentGateChecksAllFragments: false, suppressionIdentityChecked: false },
  },
  mergePolicyStaleWinner: {
    label: "Merge policy stale winner",
    description: "Graph links correctly and call center updates Maya's phone, but a stale high-priority dataset wins the profile attribute.",
    config: { ...DEFAULT_CONFIG, callCenterPhoneUpdate: true, staleFragment: true, mergePolicy: "dataset-priority", staleSourceWins: true },
  },
  threeProfiles: {
    label: "Three profiles, one customer",
    description: "No login link and an email-hash mismatch leave Maya as web, CRM, and email/mobile profiles; AJO, caps, and CJA each count her differently.",
    config: { ...DEFAULT_CONFIG, loginLinksEcid: false, emailClickIdentity: "email-hash", emailHashMatches: false, emailHashNormalization: false, namespacePriority: "ecid-first", ajoAudienceIdentity: "any-fragment", capScope: "profile", cjaPersonKey: "profile-fragment" },
  },
});

const SEVERITY_WEIGHT = { critical: 30, high: 19, medium: 10, low: 4 };
const MAYA_NODES = ["ecidWeb", "crmMaya", "emailHash", "loyalty", "ecidMobile", "emailHashVariant", "phoneNew", "ecidTablet"];

function finding(id, severity, title, detail, recommendation, area) {
  return { id, severity, title, detail, recommendation, area };
}
function event(time, area, title, detail, status = "ok") {
  return { time, area, title, detail, status };
}

export function normalizeConfig(input = {}) {
  const c = { ...DEFAULT_CONFIG, ...input };
  const enums = {
    emailClickIdentity: ["crm", "email-hash", "none"],
    consentScope: ["profile", "idSpecific"],
    namespacePriority: ["crm-first", "email-first", "ecid-first"],
    linkingRule: ["deterministic-known", "device-only", "aggressive-shared"],
    mergePolicy: ["timestamp", "dataset-priority"],
    ajoAudienceIdentity: ["crm", "ecid", "any-fragment"],
    cjaPersonKey: ["crm", "ecid", "profile-fragment"],
    capScope: ["person", "profile"],
  };
  for (const [key, values] of Object.entries(enums)) {
    if (!values.includes(c[key])) c[key] = DEFAULT_CONFIG[key];
  }
  c.capLimit = Math.min(20, Math.max(1, Number(c.capLimit) || DEFAULT_CONFIG.capLimit));
  return c;
}

function buildGraph(c) {
  const nodes = [
    { id: "ecidWeb", label: "ECID · web", namespace: "ECID (device)", person: "Maya", x: 90, y: 80 },
    { id: "crmMaya", label: "CRM ID · Maya", namespace: "CRM ID (known)", person: "Maya", x: 330, y: 80 },
    { id: "emailHash", label: "Email hash · CRM", namespace: "Email hash (known)", person: "Maya", x: 570, y: 80 },
    { id: "phone", label: c.phoneRecycled ? "Phone · recycled" : "Phone · Maya", namespace: "Phone", person: c.phoneRecycled ? "Shared/recycled" : "Maya", x: 330, y: 230 },
    { id: "loyalty", label: "Loyalty ID · Maya", namespace: "Loyalty ID (known)", person: "Maya", x: 90, y: 230 },
  ];
  const edges = [];
  const addNode = (n) => { if (!nodes.some((x) => x.id === n.id)) nodes.push(n); };
  const edge = (from, to, label, status = "linked") => edges.push({ from, to, label, status });

  const loginLinked = c.anonymousBrowsing && c.loginLinksEcid && c.linkingRule !== "device-only";
  if (c.anonymousBrowsing) {
    edge("ecidWeb", "crmMaya", loginLinked ? "login links ECID → CRM" : "login does not link ECID", loginLinked ? "linked" : "missing");
  }
  edge("crmMaya", "emailHash", "CRM record identity");
  edge("loyalty", "crmMaya", c.loyaltyLinked ? "loyalty enrolled with CRM ID" : "loyalty not linked to CRM", c.loyaltyLinked ? "linked" : "missing");

  const emailMismatch = c.emailClickIdentity === "email-hash" && !c.emailHashMatches && !c.emailHashNormalization;
  if (emailMismatch) {
    addNode({ id: "ecidMobile", label: "ECID · mobile click", namespace: "ECID (device)", person: "Maya", x: 570, y: 230 });
    addNode({ id: "emailHashVariant", label: "Email hash · variant", namespace: "Email hash (known)", person: "Maya", x: 570, y: 360 });
    edge("ecidMobile", "emailHashVariant", "email click identity");
    edge("emailHashVariant", "emailHash", "hash mismatch: no normalization", "missing");
  } else if (c.emailClickIdentity === "email-hash") {
    edge("emailHash", "crmMaya", "normalized email click resolves to CRM");
  } else if (c.emailClickIdentity === "none") {
    edge("emailHash", "crmMaya", "email click carries no identity", "missing");
  }

  if (c.phoneRecycled) {
    addNode({ id: "crmNewOwner", label: "CRM ID · new owner", namespace: "CRM ID (known)", person: "New phone owner", x: 570, y: 360 });
    if (c.phoneVerified) {
      edge("phone", "crmMaya", "recycled phone blocked by verification", "blocked");
      edge("phone", "crmNewOwner", "verified current owner");
    } else {
      edge("phone", "crmMaya", "stale phone identity on Maya", "wrong");
      edge("phone", "crmNewOwner", "recycled number now belongs here", "wrong");
    }
  } else {
    edge("phone", "crmMaya", c.phoneVerified ? "verified phone" : "unverified phone", c.phoneVerified ? "linked" : "risky");
  }

  if (c.callCenterPhoneUpdate) {
    addNode({ id: "phoneNew", label: "Phone · new (call center)", namespace: "Phone", person: "Maya", x: 90, y: 360 });
    edge("phoneNew", "crmMaya", "call-center phone update");
    if (c.staleFragment) edge("phone", "crmMaya", "stale fragment still carries old phone", "risky");
  }

  let wrongMerge = c.phoneRecycled && !c.phoneVerified;
  if (c.sharedDevice) {
    addNode({ id: "ecidTablet", label: "ECID · family tablet", namespace: "ECID (device)", person: "Shared device", x: 90, y: 360 });
    addNode({ id: "crmPartner", label: "CRM ID · partner", namespace: "CRM ID (known)", person: "Partner", x: 330, y: 360 });
    const guarded = c.sharedDeviceGuard && c.linkingRule !== "aggressive-shared";
    edge("ecidTablet", "crmMaya", "Maya logs in on tablet");
    if (guarded) {
      addNode({ id: "ecidTabletPartner", label: "ECID · tablet session 2", namespace: "ECID (device)", person: "Partner", x: 570, y: 360 });
      edge("ecidTabletPartner", "crmPartner", "synthetic guard: device identity reset/separated on logout", "blocked");
    } else {
      edge("ecidTablet", "crmPartner", "partner logs in on same ECID", "wrong");
      wrongMerge = true;
    }
  }
  return { nodes, edges, loginLinked, emailMismatch, wrongMerge };
}

function clustersOf(nodes, edges) {
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const find = (x) => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x)));
  for (const e of edges) {
    if (e.status === "linked" || e.status === "wrong" || e.status === "risky") {
      parent.set(find(e.from), find(e.to));
    }
  }
  const groups = new Map();
  for (const n of nodes) {
    const root = find(n.id);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(n);
  }
  return [...groups.values()];
}

export function simulate(input = {}) {
  const c = normalizeConfig(input);
  const findings = [];
  const timeline = [];
  const { nodes, edges, loginLinked, emailMismatch, wrongMerge } = buildGraph(c);
  const clusters = clustersOf(nodes, edges);
  const mayaClusters = clusters.filter((g) => g.some((n) => MAYA_NODES.includes(n.id)));
  const mayaProfileCount = mayaClusters.length;
  const splitProfile = mayaProfileCount > 1;
  const truePersons = 1 + (c.sharedDevice ? 1 : 0) + (c.phoneRecycled ? 1 : 0);

  timeline.push(event("Day 0 · 09:00", "Anonymous", "Maya browses anonymously", "Web events carry ECID only. ECID identifies a device/browser, not a person."));
  if (loginLinked) timeline.push(event("Day 0 · 09:12", "Login", "Login links ECID to CRM ID", "Authenticated event carries both identities, so the graph can connect device intent to the known profile."));
  else if (c.anonymousBrowsing) timeline.push(event("Day 0 · 09:12", "Login", "Login does not link the ECID", c.linkingRule === "device-only" ? "Linking rule is device-only in this synthetic design, so known identity never bridges devices." : "Authenticated identity arrives without the device identity, leaving anonymous intent split from CRM.", "warn"));
  if (emailMismatch) timeline.push(event("Day 1 · 08:03", "Email click", "Email hash does not match CRM hash", "Click identity uses an un-normalized hash variant on a mobile ECID; no edge connects it to the CRM email hash.", "warn"));
  if (c.sharedDevice) timeline.push(event("Day 1 · 19:40", "Shared device", "Family tablet used by two people", wrongMerge && !c.phoneRecycled ? "One tablet ECID co-occurs with two CRM IDs and bridges them." : "Synthetic shared-device guard separates authenticated sessions so one ECID does not bridge two CRM IDs.", wrongMerge && !c.phoneRecycled ? "error" : "ok"));
  if (c.phoneRecycled) timeline.push(event("Day 2 · 11:15", "Phone", "Phone number recycled", c.phoneVerified ? "Verification blocks the stale phone from bridging Maya to the new owner." : "Unverified recycled phone remains an identity bridge between Maya and the new owner.", c.phoneVerified ? "ok" : "error"));
  if (c.callCenterPhoneUpdate) timeline.push(event("Day 2 · 15:30", "Call center", "Phone updated by agent", "New phone is linked to Maya's CRM ID. Graph linking is correct; whether the profile shows it depends on merge policy."));
  if (c.consentOnWrongFragment) timeline.push(event("Day 3 · 07:55", "Consent", "Opt-out lands on another fragment", `Consent scope is ${c.consentScope}; the opt-out identity is not the identity AJO activates.`, c.consentGateChecksAllFragments ? "warn" : "error"));

  // Findings
  if (!loginLinked && c.anonymousBrowsing) findings.push(finding("split-anonymous", "high", "Anonymous intent split from known profile", "ECID browsing and CRM identity remain separate fragments. AJO audience qualification on CRM will miss anonymous intent; qualification on any fragment can duplicate the customer.", "Send authenticated identity with the device identity at login (and verify namespace/identity-map design), then test anonymous-to-known before activation.", "Graph linking"));
  if (emailMismatch) findings.push(finding("email-hash-mismatch", "high", "Email hash mismatch creates a duplicate profile", "The same email produces two hash values because normalization differs between CRM ingestion and email click identity. Hashing is not identity resolution unless inputs are canonicalized identically.", "Define one canonical email normalization + hashing contract for every source; reject/quarantine non-conforming hashes and regression-test plus-addressing, case, and whitespace variants.", "Identity contract"));
  if (c.emailClickIdentity === "none") findings.push(finding("email-click-anonymous", "medium", "Email click carries no usable identity", "Click behavior cannot be attributed to the known profile, weakening AJO exit/suppression logic and CJA journey fallout.", "Carry a governed known identity on click/landing events; do not rely on device identity alone for known-customer journeys.", "Identity contract"));
  if (!c.loyaltyLinked) findings.push(finding("loyalty-split", "medium", "Loyalty identity split from CRM", "Loyalty transactions form their own fragment, so tier/points attributes may not surface on the CRM-led profile used by AJO.", "Link loyalty enrollment to CRM ID at source; backfill historical loyalty identities with a governed deterministic key.", "Graph linking"));
  if (wrongMerge) findings.push(finding("wrong-merge", "critical", "Wrong merge: two people in one profile cluster", c.phoneRecycled && !c.phoneVerified ? "A recycled, unverified phone bridges Maya and the new owner. Personalization, consent, suppression, and caps can now cross between strangers." : "A shared tablet ECID bridges Maya and her partner. Personalization, consent, suppression, and caps can now cross between people.", "Treat shared/recycled identifiers as non-person keys: verify phone ownership, separate authenticated shared-device sessions (synthetic guard to validate in-org), and add wrong-merge monitoring before activation.", "Graph linking"));
  if (c.sharedDevice && !wrongMerge) findings.push(finding("shared-device-guarded", "low", "Shared device contained by synthetic guard", "The model assumes authenticated sessions separate/reset device identity on logout. This is a design assumption, not a claimed Adobe default.", "Prove the actual shared-device behavior in a sandbox with two test CRM IDs on one browser before trusting it.", "Graph linking"));
  if (c.phoneRecycled && c.phoneVerified) findings.push(finding("phone-verified", "low", "Recycled phone blocked by verification", "Phone is treated as a contact attribute until ownership is verified, so it does not bridge two CRM identities.", "Keep phone out of person-level linking unless verified and current; expire stale phone identities.", "Identity contract"));
  if (!c.phoneVerified && !c.phoneRecycled) findings.push(finding("phone-unverified", "medium", "Unverified phone used as identity", "Phone numbers change hands. Using an unverified phone as a linking identity creates future wrong-merge risk even when today's graph looks clean.", "Verify phone ownership and recency before using it for linking or suppression; prefer CRM/loyalty deterministic keys.", "Identity contract"));
  if (c.namespacePriority === "ecid-first") findings.push(finding("ecid-priority", "high", "Device namespace outranks known identity", "With ECID-first priority in this synthetic design, device fragments can become the primary profile view while CRM attributes/consent sit elsewhere. Namespace priority is a design choice with activation consequences, not a cosmetic setting.", "Make a known deterministic namespace (CRM/loyalty) authoritative for person-level activation; reserve ECID for device-level personalization.", "Namespace priority"));
  if (c.linkingRule === "device-only") findings.push(finding("device-only", "high", "Device-only linking cannot build a person profile", "Known identities never bridge devices, so every device becomes its own customer for AJO, caps, and CJA.", "Use deterministic known-identity linking for person-level use cases; keep device-only views explicitly device-scoped.", "Graph linking"));
  if (c.linkingRule === "aggressive-shared") findings.push(finding("aggressive-linking", "high", "Aggressive shared-identifier linking", "Shared identifiers (device, household phone/email) are allowed to bridge known identities. This maximizes match rate and wrong-merge risk at the same time.", "Exclude shared identifiers from person-level bridges or require a second deterministic corroborating identity.", "Graph linking"));

  const staleWinner = c.staleFragment && c.mergePolicy === "dataset-priority" && c.staleSourceWins;
  if (staleWinner) findings.push(finding("stale-winner", "high", "Merge policy lets a stale fragment win", "The graph is linked correctly, but dataset-priority merge policy surfaces the old phone over the newer call-center update. Graph correctness does not guarantee attribute correctness.", "Align merge policy with source trust + recency: timestamp wins for contact attributes, or demote the stale dataset; add attribute-level freshness checks before AJO send.", "Merge policy"));
  else if (c.staleFragment) findings.push(finding("stale-fragment", "medium", "Stale fragment present but not winning", "An old fragment still exists in the cluster. Current merge policy protects the profile view, but a future policy/dataset change can resurrect stale attributes.", "Expire or correct stale source data; monitor winning-attribute source and timestamp, not only profile count.", "Merge policy"));
  if (c.callCenterPhoneUpdate && !staleWinner) findings.push(finding("call-center-update", "low", "Call-center update surfaces correctly", "New phone is linked and merge policy lets the current value win in this scenario.", "Keep agent-entered identity changes verified and timestamped so merge policy can arbitrate them.", "Merge policy"));

  const suppressionMiss = c.consentOnWrongFragment && (!c.consentGateChecksAllFragments || !c.suppressionIdentityChecked || c.consentScope === "idSpecific");
  if (suppressionMiss) findings.push(finding("suppression-miss", "critical", "Suppression failure: opt-out on the wrong fragment", c.consentScope === "idSpecific" ? "idSpecific consent applies to a specific identity value; checking only the CRM-led profile can miss an opt-out recorded against another identity/fragment." : "Consent was recorded on a fragment AJO does not check, so the activated profile still looks eligible.", "At pre-send, evaluate consent across the resolved person/cluster and the exact identity scope being activated; prove suppression in CJA by identity namespace.", "Consent scope"));
  else if (c.consentOnWrongFragment) findings.push(finding("consent-fragment-checked", "medium", "Consent fragment risk contained by gate", "Opt-out sits on another fragment, but the pre-send gate checks all fragments in this scenario.", "Keep the all-fragment consent check after waits, retries, and channel switches; regression-test idSpecific scope.", "Consent scope"));

  // Downstream metrics
  const ajoQualifications = c.ajoAudienceIdentity === "any-fragment" ? mayaProfileCount : 1;
  const duplicateSends = Math.max(0, ajoQualifications - 1) + (wrongMerge ? 1 : 0);
  const capMultiplier = c.capScope === "profile" ? mayaProfileCount : 1;
  const effectiveCap = c.capLimit * capMultiplier;
  const ecidCount = nodes.filter((n) => n.namespace.startsWith("ECID") && MAYA_NODES.includes(n.id)).length;
  const crmCount = nodes.filter((n) => n.id.startsWith("crm")).length;
  const cjaReportedPersons = c.cjaPersonKey === "profile-fragment" ? clusters.length : c.cjaPersonKey === "ecid" ? nodes.filter((n) => n.namespace.startsWith("ECID")).length : crmCount;
  const cjaInflation = Number((cjaReportedPersons / truePersons).toFixed(2));

  if (splitProfile && c.ajoAudienceIdentity === "any-fragment") findings.push(finding("ajo-duplicate-qualification", "high", "AJO qualifies the same customer multiple times", `Audience identity is any-fragment and Maya has ${mayaProfileCount} profile clusters, so one campaign can send ${ajoQualifications} times before caps/suppression reconcile.`, "Qualify on the authoritative person namespace, deduplicate by person at entry, and test split-profile fixtures in audience evaluation.", "AJO activation"));
  if (splitProfile && c.ajoAudienceIdentity === "crm") findings.push(finding("ajo-intent-miss", "medium", "AJO CRM qualification misses split intent", "CRM-led qualification sends once, but anonymous/email intent on other fragments does not enrich eligibility or personalization.", "Fix linking first; until then, document which fragment owns eligibility, personalization, consent, and reporting.", "AJO activation"));
  if (capMultiplier > 1) findings.push(finding("cap-multiplication", "high", "Frequency cap multiplies by fragment count", `Cap is ${c.capLimit} per profile and Maya has ${mayaProfileCount} profiles, so effective cap is ${effectiveCap} sends (${capMultiplier}×) for one person.`, "Apply fatigue/capping at resolved-person level, or deduplicate fragments before capped journeys.", "AJO activation"));
  if (wrongMerge && c.capScope === "person") findings.push(finding("cap-shared", "medium", "One cap shared by two people", "Wrong merge collapses two people into one capped profile, so one person's sends can exhaust the other's allowance.", "Repair the wrong merge; monitor cap exhaustion by cluster size/person count, not only send volume.", "AJO activation"));
  if (cjaInflation !== 1) findings.push(finding("cja-distortion", cjaInflation > 1 ? "high" : "medium", "CJA person count / fallout distorted", `CJA person key (${c.cjaPersonKey}) reports ${cjaReportedPersons} persons for ${truePersons} true person(s): ${cjaInflation}×. Fallout, conversion rate, and suppression proof inherit the identity error.`, "Reconcile CJA person key to the authoritative namespace and publish identity-quality metrics beside fallout: clusters per person, wrong-merge rate, anonymous share.", "CJA measurement"));
  if (!c.suppressionIdentityChecked && !suppressionMiss) findings.push(finding("suppression-unchecked", "medium", "Suppression identity not checked at send", "Suppression may exist under a different namespace than the activated identity.", "Check suppression by resolved person and by activated identity value immediately before send.", "Consent scope"));

  timeline.push(event("Day 3 · 09:00", "AJO activation", "Audience qualification evaluated", `AJO identity=${c.ajoAudienceIdentity}; Maya qualifies ${ajoQualifications} time(s), duplicate/wrong-person sends=${duplicateSends}.`, duplicateSends ? "error" : "ok"));
  timeline.push(event("Day 3 · 09:05", "CJA measurement", "Person count reconciled", `CJA key=${c.cjaPersonKey}; reported=${cjaReportedPersons}, true=${truePersons}, inflation=${cjaInflation}×.`, cjaInflation === 1 ? "ok" : "warn"));

  findings.sort((a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity]);
  const score = Math.max(0, 100 - findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0));
  const verdict = wrongMerge || suppressionMiss
    ? "HOLD — wrong-person / suppression risk"
    : score >= 85 ? "Safe to activate with evidence"
    : score >= 60 ? "Fix identity design before scale"
    : "HOLD — identity not trustworthy";

  const fragmentsBefore = nodes.map((n) => ({ id: n.id, label: n.label, namespace: n.namespace, person: n.person }));
  const fragmentsAfter = clusters.map((g, i) => ({
    cluster: `Profile cluster ${i + 1}`,
    identities: g.map((n) => n.label),
    persons: [...new Set(g.map((n) => n.person))],
    status: g.some((n) => n.person === "Partner" || n.person === "New phone owner") && g.some((n) => MAYA_NODES.includes(n.id)) ? "wrong-merge" : g.length === 1 ? "single-fragment" : "linked",
  }));

  const evidence = [
    { method: "Identity graph inspection", proves: "Which identity values are linked, missing, blocked, or wrongly bridged", misses: "Whether merged profile attributes are fresh/correct", status: wrongMerge ? "fail" : splitProfile ? "warn" : "pass" },
    { method: "Profile / merge-policy check", proves: "Winning attribute source, timestamp, and stale-fragment behavior", misses: "Whether the underlying graph merged the right people", status: staleWinner ? "fail" : c.staleFragment ? "warn" : "pass" },
    { method: "AJO audience qualification test", proves: "Qualification count by authoritative namespace, duplicate entry, cap scope", misses: "Consent recorded later or on another fragment", status: duplicateSends ? "fail" : splitProfile ? "warn" : "pass" },
    { method: "Consent / suppression proof", proves: "Opt-out honored for activated identity and scope (incl. idSpecific caveat)", misses: "Future consent changes during waits/retries", status: suppressionMiss ? "fail" : c.consentOnWrongFragment ? "warn" : "pass" },
    { method: "CJA person-key reconciliation", proves: "Reported persons vs true persons, fallout distortion by namespace", misses: "Why fragments split/merged upstream", status: cjaInflation === 1 ? "pass" : "fail" },
    { method: "Failure injection", proves: "Shared device, recycled phone, hash mismatch, stale winner under controlled fixtures", misses: "Production data quality rates without sampling", status: findings.some((f) => f.severity === "critical" || f.severity === "high") ? "warn" : "pass" },
  ];

  return {
    config: c,
    graph: { nodes, edges },
    fragmentsBefore,
    fragmentsAfter,
    verdict,
    readinessScore: score,
    metrics: {
      truePersons,
      mayaProfileCount,
      duplicateProfiles: Math.max(0, mayaProfileCount - 1),
      wrongMerge,
      splitProfile,
      ajoQualifications,
      duplicateSends,
      suppressionMisses: suppressionMiss ? 1 : 0,
      capMultiplier,
      effectiveCap,
      cjaReportedPersons,
      cjaInflation,
      staleWinner,
    },
    findings,
    timeline,
    evidence,
  };
}

export function buildReport(result) {
  const m = result.metrics;
  const lines = [
    "# Identity Graph Breakpoint Simulator — evidence report",
    "",
    `Verdict: ${result.verdict}`,
    `Readiness score: ${result.readinessScore}/100`,
    "",
    "## Customer impact (synthetic)",
    `- True persons: ${m.truePersons}`,
    `- Maya profile clusters: ${m.mayaProfileCount} (duplicate profiles: ${m.duplicateProfiles})`,
    `- Wrong merge: ${m.wrongMerge ? "yes" : "no"} · Split profile: ${m.splitProfile ? "yes" : "no"}`,
    `- AJO qualifications: ${m.ajoQualifications} · Duplicate/wrong-person sends: ${m.duplicateSends}`,
    `- Suppression misses: ${m.suppressionMisses}`,
    `- Frequency-cap multiplier: ${m.capMultiplier}× (effective cap ${m.effectiveCap})`,
    `- CJA reported persons: ${m.cjaReportedPersons} (${m.cjaInflation}× true persons)`,
    `- Stale merge-policy winner: ${m.staleWinner ? "yes" : "no"}`,
    "",
    "## Profile clusters after linking",
    ...result.fragmentsAfter.map((f) => `- ${f.cluster} [${f.status}]: ${f.identities.join(" + ")}`),
    "",
    "## Findings",
    ...(result.findings.length ? result.findings.map((f) => `- [${f.severity}] ${f.title} — ${f.detail} Fix: ${f.recommendation}`) : ["- No material findings in this synthetic scenario."]),
    "",
    "## Evidence table",
    ...result.evidence.map((e) => `- ${e.method}: ${e.status}. Proves: ${e.proves}. Misses: ${e.misses}.`),
    "",
    "Synthetic educational model only. No Adobe org, customer data, or client code. Verify identity, merge-policy, consent-scope, and activation behavior against current Adobe Experience League documentation and sandbox tests.",
  ];
  return lines.join("\n");
}
