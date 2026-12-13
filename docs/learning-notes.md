# Learning / interview notes

- **ECID != person.** It identifies a device/browser context. Person-level activation needs a known deterministic anchor (CRM/loyalty).
- **Anonymous-to-known is an event-design problem.** If login does not carry/link device identity, intent remains split no matter how good the audience logic is.
- **Hashing != resolution.** Email hash only matches when normalization (case, whitespace, plus-addressing policy) is identical in every source.
- **Shared/recycled identifiers cause wrong merges.** Family tablets, household email/phone, and recycled numbers maximize match rate and harm at the same time.
- **Namespace priority is an activation decision.** ECID-first design can make device fragments the primary view while consent/attributes sit on CRM.
- **Linking != merge policy.** Graph decides cluster membership; merge policy decides winning attributes. Debug them separately, evidence them separately.
- **Consent has scope.** Profile-level vs idSpecific handling decides whether an opt-out on one fragment protects sends to another.
- **Caps and CJA inherit identity.** Per-profile caps multiply by fragment count; CJA person key choice inflates (fragments/ECIDs) or deflates (wrong merge) reported persons and distorts fallout.
- **Evidence stack:** graph inspection, merge-policy/winning-attribute check, AJO qualification test, suppression proof by namespace, CJA person reconciliation, failure injection with shared-device/recycled-phone/hash fixtures.
