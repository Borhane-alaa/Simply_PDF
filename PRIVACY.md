# Privacy Policy

Last updated: December 24, 2026

Simply PDF is designed to process documents locally in the user's browser.

## Data the extension handles

When the user clicks the Simply PDF toolbar button, the extension reads the
visible content of the active webpage so it can create a clean, editable print
view. That content can include text, images, links, the page title, author
information, and the source URL.

The extension also stores print-profile settings supplied by the user:

- profile name;
- organization name;
- classification label;
- profile color and placement; and
- an optional logo uploaded by the user.

## How data is used

Captured webpage content is used only to render the editable print view
requested by the user. It is held in Chrome's in-memory session storage while
the editor tab is open, and is not written to disk by the extension.

Print profiles remain in Chrome's local extension storage so they can be reused
on future documents, together with the last text size, page size, and margins
chosen. Users can edit or delete profiles from the print-profile
panel.

## Data transmission and sharing

Simply PDF does not transmit captured webpage content, print profiles, logos,
or browsing activity to the developer or to third parties. The extension has
no analytics, advertising, telemetry, user account, or remote backend.

Images referenced by a captured webpage can still be loaded by Chrome from
their original website while the print view is open. This is normal browser
behavior and is not a transmission to Simply PDF.

## Permissions

- `activeTab`: access the current page only after the user clicks the extension.
- `scripting`: run the on-demand page-cleaning function in that active tab.
- `storage`: pass the capture to the editor and save local print profiles.

Simply PDF does not request persistent access to all websites.

## Data retention and deletion

Captured content is deleted when its editor tab is closed, and always when
Chrome exits. Print profiles remain until the user deletes them or removes the extension.
Removing Simply PDF through Chrome also removes its local extension storage.

## Changes

Material changes to these practices will be documented in this policy and the
extension's release notes before an updated version is published.

## Contact

Privacy questions can be submitted through the repository's
[issue tracker](https://github.com/Borhane-alaa/Simply_PDF/issues).
