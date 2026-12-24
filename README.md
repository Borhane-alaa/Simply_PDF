<p align="center">
  <img src="docs/assets/simply-pdf-banner.svg" alt="Simply PDF — clean webpages, apply a company print profile, and save as PDF" width="100%">
</p>

<p align="center">
  A private, local-first Chrome extension for clean, consistently branded PDFs.
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-176b55"></a>
  <a href="https://github.com/Borhane-alaa/Simply_PDF/actions/workflows/validate.yml"><img alt="Validation" src="https://github.com/Borhane-alaa/Simply_PDF/actions/workflows/validate.yml/badge.svg"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-176b55">
</p>

Simply PDF is a local-first Chrome extension that turns the current webpage
into a clean, editable document and applies reusable company branding before
printing or saving it as a PDF.

![The Simply PDF editor with a print profile applied](docs/assets/store/1-editor.png)

## Features

- One-click article extraction from the active tab
- Removal of navigation, ads, forms, popups, scripts, and other page clutter
- Editable title, byline, and body text
- Click-to-remove content blocks with undo
- Show/hide images
- Text-size, Letter/A4, and margin controls
- Multiple named company print profiles
- Company logo and organization name embedded in the output
- Custom classification tags such as **INTERNAL USE ONLY** or **CONFIDENTIAL**
- Profile header or footer repeated on every printed page
- Chrome's native print dialog for physical printing or **Save as PDF**
- No server, accounts, analytics, or page-content uploads

## Install locally

1. Clone or download this repository:

   ```bash
   git clone https://github.com/Borhane-alaa/Simply_PDF.git
   ```

2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the repository folder containing `manifest.json`.
6. Pin **Simply PDF** to the toolbar if desired.

Visit an article or another content-heavy webpage and click the extension icon.
The cleaned page opens in a new tab. Edit it, remove unwanted blocks, configure
the print profile, and select **Print / Save PDF**. Choose either a physical
printer or **Save to PDF** in Chrome's print dialog.

## Create a company print profile

1. Open any captured document and select **Print profile**.
2. Create or select a named profile.
3. Enter the company name.
4. Upload a PNG, JPEG, WebP, or GIF logo smaller than 1.5 MB.
5. Enter a classification tag or choose a suggested value such as
   `INTERNAL USE ONLY`, `CONFIDENTIAL`, `RESTRICTED`, `PUBLIC`, or `DRAFT`.
6. Choose whether the branding appears at the top or bottom of every page,
   select its accent color, and save the profile.

Profiles are stored locally in Chrome. The last active profile is applied to
future captures, and another saved profile can be selected before printing.
The logo, company name, and classification tag are embedded in the printed
document.

In Chrome's print dialog, disable Chrome's own **Headers and footers** option
if you do not want the browser's URL and date added alongside the Simply PDF
profile.

For a guided MVP test, follow [docs/TESTING.md](docs/TESTING.md).

## Development

The extension has no runtime or build dependencies. Playwright is used only for
the browser tests. Edit the source files directly, then run:

```bash
npm ci
npx playwright install chromium
npm test
npm run package
```

The package command creates `release/simply-pdf-v0.2.0.zip`, ready to load,
share with testers, or use as the basis for a Chrome Web Store submission.

## Project documentation

- [Architecture](docs/ARCHITECTURE.md)
- [MVP testing guide](docs/TESTING.md)
- [Roadmap](docs/ROADMAP.md)
- [Chrome Web Store preparation](docs/CHROME_WEB_STORE.md)
- [Privacy policy](PRIVACY.md)
- [Security policy](SECURITY.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Current scope

Simply PDF is a browser extension, not an operating-system virtual printer. It
can customize webpages opened through the extension, then send them to Chrome's
print dialog. Intercepting print jobs from desktop applications would require a
native Windows, macOS, or Linux print driver/service.

Chrome blocks extensions on protected pages such as `chrome://` URLs and the
Chrome Web Store. Some highly interactive sites may also need site-specific
extraction improvements.

## Privacy

All processing happens inside Chrome. Captured page content is held in
memory (`chrome.storage.session`) and removed when the editor tab closes. The
extension makes no network requests of its own.

Print profiles remain in local extension storage until the user edits or
deletes them.

Read the complete [privacy policy](PRIVACY.md).

## License

Copyright (c) 2026 Borhane.

Released under the [MIT License](LICENSE).
