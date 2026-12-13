# Identity Graph Breakpoint Simulator

> One customer, three profiles. Two people, one profile. Consent on the wrong fragment. Identity breaks quietly — then AJO, frequency caps, and CJA each tell a different story.

An interactive, synthetic simulator for Adobe Experience Platform (AEP) identity-resolution failure modes. A synthetic customer, Maya, moves across web, mobile email click, family tablet, loyalty, phone, and call center while you change identity contracts, graph linking rules, namespace priority, merge policy, consent scope, AJO audience identity, cap scope, and CJA person key.

**Live demo:** https://prathistgowda.github.io/identity-graph-breakpoint-simulator/  
**Companion project:** [AJO Journey Failure Simulator](https://prathistgowda.github.io/ajo-journey-failure-simulator/)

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

- [ ] XDM Ingestion Contract Validator
- [ ] Consent Propagation & Suppression Proof Engine
- [ ] CJA Fallout Reconciliation
- [ ] SFMC-to-AJO Migration Analyzer
- [ ] Import/export scenario packs

## Author

**Prathist Gowda Ashwath Narayana** — AJO/CJA/AEP Developer, Adobe Certified Expert (AJO & CJA).  
[GitHub](https://github.com/prathistgowda) · [LinkedIn](https://www.linkedin.com/in/prathist) · [Medium](https://medium.com/@prathist) · [Substack](https://prathist.substack.com/)

## License

MIT. Synthetic examples only; no client code or customer data.
