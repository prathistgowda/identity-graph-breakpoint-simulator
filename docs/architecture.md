# Architecture

## Model layers

1. **Identity signals** — ECID (web/mobile/tablet), CRM ID, email hash (+ variant), phone (current/recycled/new), loyalty ID. Each signal is a graph node with a namespace and a true person.
2. **Graph linking** — edges are `linked`, `missing`, `blocked`, `risky`, or `wrong`. Connected components over linked/wrong/risky edges become profile clusters. Missing/blocked edges deliberately do not connect.
3. **Merge policy** — evaluated separately from linking. A stale fragment plus dataset-priority policy plus stale-source-wins produces a stale attribute winner inside an otherwise correct cluster.
4. **Consent scope** — profile vs `idSpecific`; opt-out fragment, all-fragment gate, and suppression-identity check combine into suppression-miss logic.
5. **Downstream impact** — AJO qualifications by audience identity, duplicate/wrong-person sends, cap multiplier by cap scope, CJA reported persons by person key vs true persons.

## Determinism

`simulate(config)` is pure: no randomness, no clock, no network. Presets are frozen config objects. This makes every breakpoint reviewable in interviews, design reviews, and regression tests.

## Honesty boundaries

Synthetic educational model only. No Adobe org connection, no customer/client data, no claim to reproduce Adobe internal graph/merge/consent/audience/reporting semantics. "Synthetic guard" behaviors are assumptions to prove in a sandbox. Verify namespace types/priorities, merge-policy options, consent scope, and limits in current Adobe Experience League documentation.
