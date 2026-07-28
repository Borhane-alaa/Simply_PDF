# Security Policy

## Supported versions

Security updates are currently provided for the latest released version of
Simply PDF.

## Reporting a vulnerability

Please do not disclose a suspected vulnerability in a public issue.

Use GitHub's private vulnerability reporting feature:

1. Open the repository's **Security** tab.
2. Select **Report a vulnerability**.
3. Include the affected version, reproduction steps, impact, and any proposed
   mitigation.

If private vulnerability reporting is not enabled yet, contact the repository
owner through their GitHub profile and request a private reporting channel.

Reports will be acknowledged as soon as practical. Please allow time to
investigate and release a fix before public disclosure.

## Security model

Simply PDF:

- uses Manifest V3;
- runs extraction only after a toolbar click;
- requests no persistent host permissions;
- removes executable page elements and event-handler attributes;
- makes no developer-controlled network requests; and
- stores user profiles only in local Chrome extension storage.

This project does not claim to provide a secure document classification or
digital-rights-management boundary. Printed classification labels are visual
markings and do not encrypt or restrict access to the resulting PDF.
