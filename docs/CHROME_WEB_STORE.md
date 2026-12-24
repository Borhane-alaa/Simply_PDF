# Chrome Web Store Preparation

Simply PDF has not yet been submitted for store review.

## Required before submission

- Run the complete [MVP test guide](TESTING.md) on current Chrome stable.
- Upload the 1280×800 screenshots in [assets/store](assets/store) and create the
  small promotional image (440×280).
- Publish the privacy policy at a stable public URL.
- Complete the developer dashboard's data-use disclosures accurately.
- Confirm contact and support information.
- Review the latest Chrome Web Store Developer Program Policies.
- Package with `npm run package` and inspect the ZIP contents.

## Single purpose

Simply PDF's single purpose is to create clean, consistently branded print
output from the webpage the user explicitly selects.

## Permission justifications

| Permission | Justification |
| --- | --- |
| `activeTab` | Read the selected page only after the toolbar is clicked |
| `scripting` | Run the on-demand local extraction function |
| `storage` | Pass one capture to the editor and save print profiles and layout choices |

The extension does not request `<all_urls>` or persistent site access.

## Suggested listing summary

> Clean up any webpage, apply a reusable company logo and classification
> profile, then print it or save it as a polished PDF.

## Data disclosure

The extension handles website content locally. This must be disclosed in the
store even though the content is not transmitted to the developer. Keep the
store disclosure synchronized with [PRIVACY.md](../PRIVACY.md).

## Monetization

If paid functionality is introduced, the listing must clearly identify what is
free, what requires payment, pricing terms, and refund terms. Payment handling
and any account system will require a new privacy and security review.
