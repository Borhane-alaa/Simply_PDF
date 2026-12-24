# Architecture

Simply PDF is a dependency-free Manifest V3 Chrome extension.

## Runtime flow

```text
Toolbar click
    │
    ▼
background.js runs an on-demand extraction function in the active tab
    │
    ├─ removes scripts, forms, navigation, ads, and unsafe attributes
    ├─ chooses the strongest article/main content candidate
    └─ normalizes image and link URLs
    │
    ▼
Capture is stored under a random key in chrome.storage.session (memory only)
    │
    ▼
editor.html opens in a new extension tab
    │
    ├─ reads the capture, which is deleted when the tab closes
    ├─ loads reusable print profiles from local storage
    ├─ allows content editing, block removal, and layout changes
    └─ renders the profile stamp in space reserved on each printed page
    │
    ▼
Chrome's native print dialog sends output to a printer or Save to PDF
```

## Files

| File | Responsibility |
| --- | --- |
| `manifest.json` | Extension identity, permissions, icons, and service worker |
| `background.js` | Active-page extraction and editor launch |
| `editor.html` | Accessible editor and print-profile interface |
| `editor.css` | Responsive screen UI and paged print styling |
| `editor.js` | Capture loading, editing controls, profiles, and printing |
| `scripts/validate.mjs` | Dependency-free static release checks |
| `test/extension.test.mjs` | Browser tests that drive the real extension |
| `scripts/package.mjs` | Dependency-free Chrome extension ZIP creation |

## Trust boundaries

Webpage markup is untrusted. The extractor removes executable and embedded
content, keeps only an allowlist of attributes, and accepts only HTTP and inline
image URLs. The result is placed in an extension page whose content security
policy blocks page scripts, frames, connections, and form submissions.

The classification label is a visual print control, not encryption, DRM, or an
access-control mechanism.
