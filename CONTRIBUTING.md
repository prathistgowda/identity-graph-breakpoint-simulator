# Contributing

Thanks for improving **Identity Graph Breakpoint Simulator**.

## Ground rules

- Synthetic examples only. Never add client code, customer data, screenshots with real profiles, credentials, or confidential implementation details.
- Keep the model honest: label assumptions, do not claim Adobe internal behavior, and verify product behavior against current Adobe Experience League documentation.
- Prefer small, deterministic changes with a scenario or test that proves the behavior.
- No new runtime dependencies without a clear reason; the demo must remain GitHub Pages-friendly.

## Before opening a pull request

```bash
npm test
node --check src/engine.js
node --check src/app.js
```

Describe the scenario changed, expected customer/downstream impact, and any documentation updated.
