![Identity Graph Breakpoint Simulator](assets/banner.svg)

# Identity Graph Breakpoint Simulator

**Project context:** Credit One Bank · Aug 2024–Nov 2026. Company named as project context only. Patterns from that project work, rebuilt here as a synthetic system — the simulator itself was not used in the project; no client data/official endorsement.

[![CI](https://github.com/prathistgowda/identity-graph-breakpoint-simulator/actions/workflows/ci.yml/badge.svg)](https://github.com/prathistgowda/identity-graph-breakpoint-simulator/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-0ea5e9?style=flat-square)](https://prathistgowda.github.io/identity-graph-breakpoint-simulator/)
[![Release](https://img.shields.io/badge/Release-v1.0.0-a78bfa?style=flat-square)](https://github.com/prathistgowda/identity-graph-breakpoint-simulator/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)
[![JavaScript](https://img.shields.io/badge/JavaScript-No%20dependencies-f7df1e?style=flat-square&logo=javascript&logoColor=111827)](package.json)
[![Synthetic](https://img.shields.io/badge/Data-Synthetic%20only-a78bfa?style=flat-square)](#limitations--boundaries)

| Live demo | Repository | Tests | Docs |
|---|---|---|---|
| [Open simulator](https://prathistgowda.github.io/identity-graph-breakpoint-simulator/) | [GitHub](https://github.com/prathistgowda/identity-graph-breakpoint-simulator) | 10 tests · `npm test` | [Architecture](docs/architecture.md) · [Scenarios](docs/scenarios.md) · [Learning notes](docs/learning-notes.md) |

![Identity Graph Breakpoint Simulator social preview](assets/social-preview.jpg)

## Demo

![Identity Graph Breakpoint Simulator animated demo: problem, engine checks, verdict and evidence](assets/demo.gif)

## What it proves

- Identity contract quality across ECID, CRM ID, email hash, phone, and loyalty ID
- Graph linking versus merge-policy attribute arbitration
- Shared-device and recycled-phone wrong-merge risk
- Consent scope across profile fragments
- AJO duplicate qualification, cap multiplication, suppression misses, and CJA person inflation

> Synthetic educational model only. No Adobe org, client code, customer data, fake metrics, or claimed production execution.

> One customer, three profiles. Two people, one profile. Consent on the wrong fragment. Identity breaks quietly — then AJO, frequency caps, and CJA each tell a different story.

An interactive, synthetic simulator for Adobe Experience Platform (AEP) identity-resolution failure modes. A synthetic customer, Maya, moves across web, mobile email click, family tablet, loyalty, phone, and call center while you change identity contracts, graph linking rules, namespace priority, merge policy, consent scope, AJO audience identity, cap scope, and CJA person key.


## The distinction this project teaches

| Layer | Question it answers | Failure when wrong |
|---|---|---|
| Identity contract | Are ECID, CRM ID, email hash, phone, and loyalty ID captured canonically? | Hash mismatch, unverified/recycled phone, anonymous click |
| Identity graph linking | Which identity values are connected into a cluster? | Split profile or wrong merge |
| Merge policy | Which fragment attributes win in the profile view? | Stale phone/email/address surfaces despite a correct graph |
| Consent scope | Does permission apply to the profile or a specific identity (`idSpecific` caveat)? | Opt-out honored on one fragment, send on another |
| Activation / measurement | Which namespace qualifies, caps, suppresses, and counts? | Duplicate sends, cap multiplication, CJA inflation/deflation |

Graph linking ≠ merge policy. A correct graph can surface a stale attribute; a correct merge policy cannot repair a wrong merge.

## Scenarios

- **Clean identity** — anonymous browsing logs in; known identities agree; one person everywhere.
- **Anonymous-to-known** — login does not link ECID, so intent stays on a device fragment.
- **Shared device wrong merge** — family tablet ECID bridges Maya and her partner.
- **Email hash mismatch** — un-normalized email hash creates a separate mobile profile.
- **Phone recycled** — unverified recycled phone bridges Maya to a stranger.
- **Consent on wrong fragment** — `idSpecific` opt-out on an email fragment, AJO activates CRM.
- **Merge policy stale winner** — graph correct, call-center update loses to a stale high-priority dataset.
- **Three profiles, one customer** — web + CRM + email/mobile; AJO qualifies 3×, cap multiplies 3×, CJA counts 3 persons.

Every scenario produces an identity-graph visualization, fragments before/after linking, merge/split verdict, readiness score, customer impact (duplicate sends, suppression misses, cap multiplier, CJA person inflation), severity-ranked findings with fixes, timeline, evidence table, copyable report, and JSON download.

## Run locally

No dependencies are required.

```bash
npm test
npm start
```

Then open <http://localhost:4173>. The engine is a pure, deterministic JavaScript module tested with Node's built-in test runner: same config, same clusters, findings, metrics, and verdict.

## Architecture

```text
index.html          Accessible single-page interface
src/app.js          UI state, presets, SVG graph rendering, report export
src/engine.js       Deterministic identity engine (graph, clusters, impact, evidence)
src/styles.css      Responsive dark UI
tests/              Node test-runner coverage (10 tests)
docs/               Architecture, scenario design, learning/interview notes
```

See [docs/architecture.md](docs/architecture.md), [docs/scenarios.md](docs/scenarios.md), and [docs/learning-notes.md](docs/learning-notes.md).

## Interview talking points

- ECID is a device/browser identity, not a person; known namespaces (CRM, loyalty) should anchor person-level activation.
- Anonymous-to-known only works if the authenticated event actually carries/links the device identity.
- Email hashing is not identity resolution unless normalization is canonical across every source.
- Shared devices and recycled phone numbers are non-person keys; aggressive linking trades match rate for wrong merges.
- Namespace priority and linking rules are activation decisions, not cosmetic settings.
- Merge policy arbitrates attributes inside a cluster; it cannot fix split/wrong clusters.
- Consent scope matters: profile-level vs `idSpecific` checks can produce suppression misses across fragments.
- Frequency caps and CJA person counts inherit identity quality: fragments multiply caps and inflate persons; wrong merges deflate persons and share caps.
- Evidence means graph inspection + merge-policy check + AJO qualification test + suppression proof + CJA reconciliation + failure injection — no single view proves identity.

## Limitations / boundaries

This is an educational synthetic model. It does **not** connect to Adobe Experience Platform, does not use customer or client data, and does not reproduce Adobe's internal identity-graph, profile-merge, consent, audience-evaluation, or reporting semantics. Items labelled "synthetic guard/assumption" (for example shared-device session separation) are design hypotheses to prove in a sandbox, not claimed Adobe defaults. Exact namespace behavior, identity types/priorities, merge-policy options, consent scope handling, and product limits must be verified against current Adobe Experience League documentation for the org and product version in use.

## Roadmap

- [x] XDM Ingestion Contract Validator
- [ ] Consent Propagation & Suppression Proof Engine
- [ ] CJA Fallout Reconciliation
- [ ] SFMC-to-AJO Migration Analyzer
- [ ] Import/export scenario packs

## Companion projects

- [AJO Journey Failure Simulator](https://github.com/prathistgowda/ajo-journey-failure-simulator) · [Live demo](https://prathistgowda.github.io/ajo-journey-failure-simulator/)
- [XDM Ingestion Contract Validator](https://github.com/prathistgowda/xdm-ingestion-contract-validator) · [Live demo](https://prathistgowda.github.io/xdm-ingestion-contract-validator/)
- [Consent Propagation & Suppression Proof Engine](https://github.com/prathistgowda/consent-propagation-suppression-proof-engine) · [Live demo](https://prathistgowda.github.io/consent-propagation-suppression-proof-engine/)
- [Portfolio](https://github.com/prathistgowda/prathistgowda.github.io) · [Live site](https://prathistgowda.github.io/)
- [Project board](https://github.com/users/prathistgowda/projects/1) — flagship status + roadmap

## Author

**Prathist Gowda Ashwath Narayana** — AJO/CJA/AEP Developer, Adobe Certified Expert (AJO & CJA).  
[GitHub](https://github.com/prathistgowda) · [LinkedIn](https://www.linkedin.com/in/prathist) · [Medium](https://medium.com/@prathist) · [Substack](https://prathist.substack.com/)

## License

MIT. Synthetic examples only; no client code or customer data.


## Expert decision brief

- **Decision:** Merge, split, or hold — graph linking is not merge policy.
- **Failure seam:** A shared device or recycled phone bridges two people, while consent sits on a fragment the journey never sees.
- **Proof to demand:** Namespace priority and linking rules stated explicitly; merge-policy winner traced per attribute; consent fragment reconciled to journey identity; CJA person count explained fragments → clusters.
- **Hold / rollback trigger:** Any wrong-merge bridge or consent on an unlinked fragment. Hold activation until the bridge identity is quarantined.

Synthetic, deterministic proof only — verify product behaviour against current Adobe Experience League documentation and sandbox evidence before applying to a live org.

## Resume skill mapping

XDM schemas, identity namespaces, ECID/EID resolution, merge policies, and Real-Time Customer Profile stitching — the resume's anonymous-to-known targeting work, modelled synthetically.

Credit One Bank is named as project context only; no client data is published here, examples are synthetic and labelled.
