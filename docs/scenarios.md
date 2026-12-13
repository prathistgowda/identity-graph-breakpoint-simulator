# Scenario design

| Preset | Breakpoint | Primary lesson |
|---|---|---|
| Clean identity | None | Baseline: one cluster, one qualification, cap 1x, CJA 1x |
| Anonymous-to-known | Login does not link ECID | Device intent split from CRM; AJO misses or duplicates |
| Shared device wrong merge | Tablet ECID bridges two CRM IDs | Shared identifiers are non-person keys |
| Email hash mismatch | Un-normalized hash variant | Canonicalization contract beats hashing |
| Phone recycled | Unverified recycled phone | Contact attribute != person key without verification/recency |
| Consent on wrong fragment | idSpecific opt-out, CRM activation | Suppression must check scope + fragments at pre-send |
| Merge policy stale winner | Dataset priority beats call-center update | Graph correct, attribute wrong: linking != merge policy |
| Three profiles, one customer | No login link + hash mismatch + ECID priority | AJO 3x, cap 3x, CJA 3 persons for one customer |

Custom mode: change one control at a time. Watch clusters first, then sends/caps/CJA — downstream numbers are consequences, not root causes.
