# MVP Testing Guide

This guide is intended for the first hands-on Simply PDF test.

## Install

1. Run `npm run validate`.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository directory.
6. Confirm **Simply PDF 0.1.0** appears without errors.

After changing source files, select the extension's **Reload** button on
`chrome://extensions`.

## Core test

1. Open a public, text-heavy article.
2. Click the Simply PDF toolbar icon.
3. Confirm a new editor tab opens.
4. Verify the title, source URL, paragraphs, links, and images are readable.
5. Edit a sentence.
6. Select **Remove blocks**, remove a paragraph, and confirm **Undo** restores
   it.
7. Toggle images and change the text size.
8. Test Letter and A4 with normal, narrow, and wide margins.

## Print-profile test

1. Open **Print profile**.
2. Create a profile named `MVP Test`.
3. Enter a company name and upload a logo under 1.5 MB.
4. Enter `CONFIDENTIAL`, select a color, and save the profile.
5. Print a document long enough to produce at least three pages.
6. In print preview, disable Chrome's own **Headers and footers**.
7. Confirm the logo, company, and label repeat on every page without covering
   document content.
8. Save the output as PDF and reopen it.
9. Switch the profile to the bottom position and repeat.
10. Open another webpage and confirm the saved profile is available.

## Privacy and permissions test

1. Confirm the extension requests only `activeTab`, `scripting`, and `storage`.
2. Confirm clicking the extension on `chrome://extensions` shows a useful error.
3. Open DevTools for the editor and check that no requests are sent to a
   Simply PDF server. Original webpage images may still load from their source.
4. Delete a print profile and confirm it no longer appears after reopening the
   editor.

## Suggested test pages

Test at least:

- a simple blog post;
- a news article;
- technical documentation with code blocks and tables;
- a long article producing three or more pages;
- a right-to-left or non-Latin page; and
- a page behind a login that you are authorized to view.

## Report a result

Use the bug-report issue template. Include Chrome version, operating system,
page URL when it is safe to share, expected result, actual result, and
screenshots with sensitive content removed.
