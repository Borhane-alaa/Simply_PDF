# Contributing to Simply PDF

Thank you for helping improve Simply PDF.

## Before opening a change

- Search existing issues and pull requests.
- Use an issue for significant behavior or design changes.
- Keep the extension's single purpose: clean and brand webpage print output.
- Preserve the local-first privacy model.
- Do not add remote code, analytics, advertising, or broad host permissions.

## Local workflow

1. Fork and clone the repository.
2. Create a focused branch.
3. Make the change.
4. Run `npm ci`, `npx playwright install chromium`, and `npm test`.
5. Manually test the extension using [docs/TESTING.md](docs/TESTING.md).
6. Open a pull request using the repository template.

## Code style

- Use dependency-free browser JavaScript unless a dependency has a compelling,
  documented benefit.
- Prefer clear names and small functions.
- Maintain keyboard access and visible focus states.
- Treat captured webpage markup as untrusted input.
- Keep permissions limited to current, user-visible functionality.

## Pull requests

Explain the user impact, privacy or permission changes, and validation
performed. Include before/after screenshots for visible interface changes.

By contributing, you agree that your contribution is licensed under the MIT
License used by this repository.
