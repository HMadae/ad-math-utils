# Contributing

Small, boring pull requests are the ones that get merged.

## Before you open a PR

```bash
# Python
cd python && python3 -m pytest -q

# JavaScript
node --test
```

Both suites must pass. If you change a number that a test asserts, explain in
the PR why the old number was wrong — the tests are the specification here.

## Rules for this library

- **No dependencies.** Python uses only the standard library; the JavaScript
  build has an empty `dependencies` block and must stay that way. If a change
  needs a package, the change belongs in your application, not here.
- **Both languages or neither.** A new function goes into
  `python/ad_math_utils/__init__.py`, `src/core.cjs`, `src/index.mjs` and
  `index.d.ts`, with the same name in snake_case and camelCase, the same
  result keys (snake_case) and the same validation errors.
- **Reject impossible input.** Zero or negative money, rates outside (0, 1],
  and effects that produce a conversion rate above 100% raise instead of
  returning `Infinity` or `NaN`.
- **Say what the number is not.** Every docstring states the assumption the
  formula depends on. Keep that honest when you edit.

## Reporting a wrong result

Open an issue with the inputs, the value you got, the value you expected, and
where the expected value comes from (a spreadsheet, a platform report, a
textbook). That is enough to reproduce it.
