# Changelog

All notable changes to Simply PDF will be documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-24

### Fixed

- The print profile now appears on every printed page without covering text.
- Spaces can be typed in the company, classification, and profile name fields.
- **Remove blocks** removes one paragraph, heading, list item, table, or figure
  instead of a whole wrapped article.
- **Undo** restores a removed block without discarding text typed afterwards.
- Pages with several articles, and pages wrapped in a form, are captured whole.
- Hidden page text is no longer captured, and the title is no longer repeated.
- Lazy-loaded and inline images are captured. Tracking pixels are dropped.
- Selecting a saved profile now makes it the default for future captures.
- Failed profile saves, such as when storage is full, are reported.
- Long tables continue across pages instead of leaving large gaps.

### Added

- Reloading the editor keeps the capture, and closing it warns about edits.
- Text size, page size, and margins are remembered.
- Right-to-left pages keep their direction.
- Keyboard support for removing blocks, and Escape to close panels.
- The edited title is used as the suggested PDF file name.
- Automated browser tests.

### Security

- Captured `link`, `meta`, and `base` elements are removed. Previously a page
  could load its stylesheet in the editor or navigate the editor away.
- Captured attributes use an allowlist, and the editor has a strict content
  security policy.
- Captures are held in memory-only session storage, not written to disk, and
  are deleted when the editor tab closes.

### Changed

- Chrome 112 or later is required.

## [0.1.0] - 2026-07-28

### Added

- One-click extraction of the active webpage into a clean print editor.
- Editable title, byline, and article body.
- Block removal with undo.
- Image visibility, text size, page size, and margin controls.
- Multiple locally stored company print profiles.
- Repeating logo, organization, and classification header or footer.
- Native Chrome printing and Save to PDF.
- Local-only processing with no analytics or backend.
- Validation, packaging, privacy, security, contribution, and testing
  documentation for the public MVP.

[Unreleased]: https://github.com/Borhane-alaa/Simply_PDF/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/Borhane-alaa/Simply_PDF/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Borhane-alaa/Simply_PDF/releases/tag/v0.1.0
