# Vocab-GAP Flashcards

[Open the mobile trainer](https://brixeron.github.io/vocab-gap-flashcards/)

Version 0.42 includes **352 bilingual English–Ukrainian flashcards in 23 modules**: one introductory recall card for every topic in the 225-topic learning curriculum, plus 57 additional HTTP, URI, resource API, curl, JSON, API error, versioning, pagination, idempotency key and contract testing cards (including the original 10) and 33 authentication and authorization cards, and fourteen additional OOP cards on encapsulation, mutable state, invariants, abstraction, behavioral contracts, polymorphism, dynamic dispatch, duck typing, overriding/overloading, association multiplicity, navigability and ownership, shared aggregation and whole–part semantics, and 23 additional microservices architecture, service discovery, API gateway/BFF, resilience, messaging, Saga, Outbox and data ownership cards. Each question and answer shows the original English and its Ukrainian translation together. Questions and answers are independently authored summaries of general technical concepts, not personal assessment transcripts. This is a recall deck, not an exhaustive textbook or a measure of mastery.

## Features
- Tap to reveal the answer, then mark the card known or missed.
- Select a module, All topics or an imported priority subdeck. Standard counters and review modes apply to normal modules; the priority subdeck uses navigation only.
- Import a local priority subdeck via a URL fragment such as `#focus=gap-001,gap-002`. Only existing stable card IDs are accepted; duplicates are removed, order is preserved and invalid IDs ignored. A valid import replaces the previous local selection and starts an ordered, unrated pass. An explicit empty `#focus=` clears the subdeck without deleting any cards. Select another module to return to standard self-review. The selection is saved in browser storage, is not embedded in the published deck or sent to a backend, and does not change any ratings. Reopen an updated import link to replace it. The site does not read private learning history; the selection can be generated externally from a private learning record.
- Due mode prioritizes previously reviewed due cards before new cards; All and Missed modes remain available.
- Review intervals: 1, 3, 7, 14, 30, 60 and 120 days. Missed cards are immediately due.
- Successful early practice does not accelerate the schedule.
- The interface remains Ukrainian and module names remain English. Every card side displays English first and Ukrainian underneath; normal modules use one shared review rating.
- Installable PWA and offline review after the first successful online cache preparation.
- Existing HTTP card IDs and the localStorage key are preserved. Reviews of the original 10 cards remain valid; additional cards use stable gap-NNN, http-NNN, auth-NNN, micro-NNN or oop-NNN IDs.
- The selected module, local subdeck, ratings and theme are stored in the browser. No backend, analytics, personal data or cross-device synchronization.

## Run locally
`python -m http.server 8000`, then open `http://localhost:8000`.

## Install and update
On Android Chrome use the Install button or browser menu; on iOS Safari use Share → Add to Home Screen. After the offline-ready indicator appears, the cached deck is available without a connection, subject to browser storage availability. When an update is offered, activate it using the update button. Ratings persist; the current review pass restarts. Do not clear browser site data if you want to retain ratings.

## Files
- index.html — interface
- style.css — responsive styling
- app.js — review, module selection and storage
- cards.json — bilingual deck with stable IDs; front/back contain English, front_uk/back_uk contain Ukrainian
- manifest.webmanifest — installation metadata
- sw.js — versioned app-shell cache
- icons/ — application icons

When changing static assets, bump matching cache and asset versions in index.html, app.js and sw.js. Preserve stable card IDs. Service Workers require HTTPS or localhost.

## Further reading
- [HTTP Semantics (RFC 9110)](https://www.rfc-editor.org/rfc/rfc9110.html)
- [HTTP Caching (RFC 9111)](https://www.rfc-editor.org/rfc/rfc9111.html)
- [Python documentation](https://docs.python.org/3/)
- [PostgreSQL documentation](https://www.postgresql.org/docs/)
- [Git documentation](https://git-scm.com/docs)
- [OWASP cheat sheets](https://cheatsheetseries.owasp.org/)
- [Kubernetes documentation](https://kubernetes.io/docs/)
- [Docker documentation](https://docs.docker.com/)
