# Changelog: Reviewer shortlist

## 2026-12-07: Contact form

- Spec: #50
- Tickets: none
- When a search for reviewers fails, the note links to the [contact form](../contact/README.md) to report it, with the submission attached.

## 2026-12-05: MapTiler map

- Spec: none. Pull request: #31
- The map shows MapTiler's streets-v4 style, with its logo and credits, when `NEXT_PUBLIC_MAPTILER_KEY` is set. Without it, the map keeps OpenStreetMap.
- The light lines between tiles at half zoom levels are gone.
- To use it, set `NEXT_PUBLIC_MAPTILER_KEY` and restart or redeploy.

## 2026-12-04: Reviewer shortlist

- Spec: #14 (milestone "Reviewer shortlist")
- Tickets: #15, #16, #17, #18, #19, #20
- Feature created: signed-in users get a shortlist of reviewers for a submission, on a map and with the reasons for each one.
- Submissions are saved, and can be reopened and run again.
- Run `npm run db:migrate` before using it.
