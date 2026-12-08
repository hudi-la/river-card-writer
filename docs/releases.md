# River releases

## 2026-10-21 — full article export

- Source: `a4fb508a96ffff3c8df41d919a3a815086e31643`
- GitHub branch: `codex/river-fulltext-mcp` (repository renamed to `hudi-la/river-card-writer`).
- Cloudflare production deployment: `c39cad59`.
- Previous production: `16c89cac-e7e9-43f9-b828-e9c0519a1995`, source `c92881f`.
- Full article export enabled; MCP source included but backend not deployed and UI hidden.
- Validation: 791 frontend tests, production build, MCP HTTP/OAuth integration test,
  browser export preview and actual TXT download with first and last paragraphs checked.

## 2026-10-21 — shareable snapshots

Full-article sharing uses Cloudflare D1 and existing Supabase user authentication.
No Supabase schema or function deployment is needed for this feature. Deployment
source is `da386550c7970fd59ee62159f6b7425f84448919`; Cloudflare production
deployment is `a4d4dd99` (preview `a4481283`). Previous production `c39cad59`
is the rollback target. Verification: 799 frontend/server
unit tests and production build; only synthetic text is used for public smoke tests.


Production HTML and plain-text routes were checked with synthetic Chinese/English
paragraphs in exact alternating order. Unauthenticated and invalid-token management
requests returned 401. Existing Supabase auth configuration was verified separately.
No real user article was published for testing. The current GPT web fetch tool could
not open the newly created test URL, although ordinary HTTP retrieval succeeded;
therefore direct GPT link retrieval is not claimed as verified. Copy-full-text is
retained as a fallback. Synthetic snapshots are deleted after verification.

## 2026-10-21 — MCP enabled in production

- Source: `19904b2` on `codex/river-fulltext-mcp`.
- Cloudflare production deployment: `a6f44a5c`; previous: `a4d4dd99`.
- Supabase project: `jjgvvtrsnoqnoigukobi`; deployed `river-auth` and `river-mcp`.
- Applied migration `20261021000000_river_mcp_tokens` and recorded migration history.
- Server: https://card-writer.pages.dev/api/river-mcp
- Production UI now exposes the read-only connection key manager.
- Live validation: OAuth discovery, HTML consent, PKCE token exchange, code replay
  rejection, MCP initialization and three tools, owner-only search, cross-owner
  read denial, alternating Chinese/English full article and chapter output, and
  parent-key revocation invalidating the OAuth token. All synthetic test users,
  articles, tokens and OAuth client were removed.
- Frontend build passed; production asset and OAuth metadata verified. Earlier
  source validation passed 799 tests. Actual connection in the user's ChatGPT
  account remains a user setup step and is not claimed as tested.

## 2026-10-22 — share retrieval compatibility

- Source `037c9fd`, production deployment `6fdc75a2`; rollback `a6f44a5c`.
- Added real robots.txt (previously the SPA fallback returned HTML), allowing
  shared-page retrieval while disallowing GPTBot and API crawling. Share pages
  retain noindex and no-store; removed nofollow/noarchive and advertise their
  complete plain-text alternative.
- Eight sharing tests and production build passed. Live HTML/plain text and
  robots verified on river.hudiworks.com; bilingual ordering retained.
- GPT web fetch still reports inaccessible for both River homepages and shares.
  A short deployment tail recorded the curl control request (200) but no GPT
  request. This does not establish whether an upstream edge rule or the fetch
  service is responsible. Zone security inspection lacked API permissions.
  Direct HTTP reads succeed, including a ChatGPT-User user-agent; this is not
  proof that all ChatGPT clients can fetch the links. Synthetic share removed.

## 2026-10-29 accessibility

Production source: `0c5013c` on GitHub `codex/accessibility-20261028`.
Pages deployment: `4e9b0f85.card-writer.pages.dev`; custom domain resource references match the build.
Based on production `cbc6200`, retaining full article sharing, export and typeset reading.
Native shelf/outline controls, named editor, keyboard positioning controls, modal focus trapping/restoration, visible focus and reduced motion. 803 tests in 61 files and production build passed.
Rollback: previous Pages production deployment `de16b947-bd5c-4b60-865b-88a3bac5d61f`. No database migration.

## 2026-11-05 — private article version history

- Production: https://river.hudiworks.com/ (Cloudflare Pages project `card-writer`).
- Published source: `b8cac80530f4f9fe0d3e0c3b45b92ac67207c28b`.
- GitHub: `hudi-la/river-card-writer`, branch `codex/river-article-versions`.
  Source was committed and successfully pushed before deployment.
- Production deployment: `fab51765-760e-4a1f-a501-63164ef53786`
  (`https://fab51765.card-writer.pages.dev`), source `b8cac80`.
- Rollback target: `4e9b0f85-b8fe-4aa4-97b7-f0f654b65d8d`, source `0c5013c`.
  Production was rechecked immediately before release and had no newer deployment.
- Applied only `server/versions.sql` to D1 `river-shares`: additive private
  `article_versions` table and owner/article index. Existing Supabase article
  tables and public shares were not changed. Leave the new table intact on rollback.
- Signed-in users can name versions, preview paragraph additions/removals and
  card changes, download complete version backups, create independent copies, and
  restore an old version after a durable safeguard of current content. Opening
  snapshots and changed content checked every five minutes supply up to thirty
  automatic versions. History is private to its owner and includes book-specific
  materials, formatting and translations; universal boxes are excluded.
- Verification: 819 tests in 64 files (16 new feature tests), production build and
  Pages Functions compilation passed. TypeScript diagnostics match the existing
  production baseline; no new type failures. Desktop/mobile dialog and restored
  editor persistence verified in a browser with synthetic fixtures.
- Live verification: custom-domain HTML and all three referenced build assets
  match the published build by SHA-256. OAuth resource metadata and robots.txt
  retained HTTP 200. Anonymous and invalid-token history requests returned 401.
  Two temporary authenticated users verified complete immutable snapshot save/read,
  cross-owner read rejection and empty history, and automatic-history deduplication.
  A real production browser session verified named save, old-version preview,
  paragraph diff, copy, safeguard-before-restore and continued editing with no
  history API failures. Subsequent direct cloud reads confirmed the copied article,
  restored edits and the safeguard containing the replaced current content.
- Cleanup: all synthetic versions, articles, universal-box rows and both temporary
  users were removed, with zero matching private version rows and user deletion
  confirmed. Temporary credentials were deleted locally. No real user articles
  were used for acceptance testing.

## 2026-11-05 — temporarily pause note editing

- Published source: `272b7b9`, pushed to GitHub branch `codex/river-disable-notes-20261105`.
- Production: https://river.hudiworks.com/ ; deployment https://2dc08ae5.card-writer.pages.dev .
- Verified prior live source `b8cac80` / deployment `fab51765-760e-4a1f-a501-63164ef53786`; isolated checkout retains all version-history functionality.
- Disable outline hover note popovers, card-handle click note popovers and detail-view note editing using one reversible flag. Existing notes remain stored and visible; drag/reorder and document commands remain intact. No database changes.
- Verification: 817 tests across 64 files passed; production build and Functions compilation passed. Custom-domain HTML and all referenced JS/CSS assets match the published build byte-for-byte.
- Rollback: restore the prior Pages deployment above. No data rollback needed.

## 2026-11-05 — integrated outline move handles

- Published source `6fa1870`, GitHub branch `codex/river-integrated-move-handle-20261105`; deployment https://2ffa9804.card-writer.pages.dev ; production https://river.hudiworks.com/ .
- Baseline and rollback: `272b7b9`, Pages deployment `2dc08ae5-dbb4-4ae9-ba74-3aaf8a2a4d58`. No database or user-content changes.
- Removed the separate move row. Six-dot buttons now support pointer dragging and click/Enter/Space to open a destination selector, in both sidebar and detailed outline. Escape closes and returns focus. Pointer capture starts only after the drag threshold; completed drags suppress accidental clicks.
- Handles use a fixed 24px area, align vertically to their rows and share the same right edge. Reserved row padding keeps word counts clear and visible.
- Verification: initial full suite 817/817 passed; final targeted suite 67/67 passed including two new click/keyboard/drag regression tests. Production build and Functions compilation passed. Isolated Chrome fixtures verified all five hierarchy rows with zero vertical-center error and identical right edges, actual keyboard reorder, pointer reorder and no accidental menu after dragging. Screenshot reviewed. Custom-domain HTML and all referenced assets match published files byte-for-byte.

## 2026-11-11 — prevent new-manuscript and stale-tab loss

- Production https://river.hudiworks.com/ ; published source
  `2cbb7cef5e1192c7e9c771e2c57e6184198456f5`, successfully pushed before deployment
  to `hudi-la/river-card-writer`, branch `codex/river-save-safety-20261111`.
- Pages production deployment `d5b3c918-b91b-46d9-aae0-f9ce2520f1b9`
  (https://d5b3c918.card-writer.pages.dev).
- Baseline/rollback `6fa1870`, deployment `2ffa9804-e4dd-4204-ac6d-487b5a9cb4dc`;
  latest production rechecked immediately before publishing. No database migrations.
- New books use UUIDs immediately. Automatic/manual saves share an acknowledged,
  serialized retry queue; failed downloads no longer imply an empty cloud.
  Per-book local records recover manuscripts after stale whole-library overwrites;
  detected same-book window conflicts retain both versions. Persistent sync/disk
  error status provides retry and backup actions.
- Baseline-failing reproductions and production read-only UUID rejection establish
  the defects. Exact historical tab-write sequence is not available. Details and
  remaining cross-device/storage limits: `docs/save-safety-20261111.md`.
- Validation: full suite 833/833 before final local-write acknowledgement fix;
  final affected store/snapshot/loss regressions 100/100 (one additional test).
  Production build and Functions compilation pass; no new TypeScript diagnostics.
  Synthetic browser fixture verified offline error/retry controls and recovery
  after simulated stale-library overwrite/reload, without real user data.
- Live custom-domain HTML and all referenced JS/CSS match build bytes. Entry
  `main-C_U4NNtX.js`, shared `styles-D6oNj9S7.js`, CSS `styles-D9MeSbYU.css`.
  Signed-in production browser displayed the recovered manuscript and transitioned
  from syncing to cloud-saved. No user manuscript edited for verification.
- Existing browser tabs keep the previous JavaScript until reopened/refreshed;
  preserve any unsaved contents before refreshing. Rollback leaves local per-book
  records and private cloud histories intact but reintroduces old save behavior.

## 2026-11-11 — manuscript recovery and destructive-save safeguards

- Production https://river.hudiworks.com/ ; published source
  `979498b9283ff9f540ed654db02ba14dc0b7218c`, pushed to GitHub branch
  `codex/river-recovery-audit-20261111` before publishing.
- Pages deployment `a52aed00-daba-4a33-bf3d-734b1f5d011c`
  (https://a52aed00.card-writer.pages.dev).
- Baseline/rollback: source `2cbb7ce`, deployment
  `d5b3c918-b91b-46d9-aae0-f9ce2520f1b9`; rechecked before publishing.
  No database migration; rollback retains cloud history and restored copies.
- Add owner-scoped manuscript recovery with latest non-empty history, full preview,
  pagination and restoration as a separate copy. Account changes invalidate pending previews.
- Update mounted editor when the same document changes externally; reject delayed
  writes to another book and preserve conflicting edits as independent copies.
- Require a historical snapshot before syncing a clear/delete; failed snapshots
  preserve the pending operation for retry without destructive cloud writes.
- Audited available private histories and backups; recovered missing content with
  verified, additive inserts. User data and private audit files are excluded from Git.
- Validation: 843 tests across 68 files pass; production and Functions builds pass;
  no new TypeScript diagnostics versus baseline. Old-source reproduction fails as
  expected. Local browser verifies remote document replacement and copy recovery.
  Signed-in production verifies restored books, cloud-saved status, recovery listing
  and full preview without editing manuscripts. Main/share HTML and all referenced
  JS/CSS match local build bytes (following the standard share.html redirect).
- Existing tabs load the fixes when reopened/refreshed; preserve unsaved work first.
  Full cross-device compare-and-swap conflict resolution remains outside this release.

## 2026-11-27 — Whole-card vocabulary prep

- Production: https://river.hudiworks.com/ ; source `a0ef8aeb93f0a520bb6b2a8927ac12ad9bad274c`, pushed and remote-verified on `codex/river-reprep-20261127` before deployment.
- Cloudflare Pages production deployment: `9374ac11-8d1c-4a9a-a4c5-9deddb510ec2` (https://9374ac11.card-writer.pages.dev).
- Restores the whole-card re-prep action; successful results replace prior hints atomically, with book/account and concurrent hint-change safeguards. Failed requests preserve existing hints.
- Verified baseline/rollback: source `979498b`, deployment `a52aed00-daba-4a33-bf3d-734b1f5d011c`. No database/schema changes or production manuscript writes.
- Validation: 844 tests across 68 files passed; production build and Pages Functions compilation passed. Production index/share HTML and every referenced JS/CSS asset returned HTTP 200 and matched local build bytes. Deployment listing confirms Production source `a0ef8ae`.
- No paid model request was made for deployment verification. This subsequent documentation commit does not change the deployed runtime source.

## 2026-11-27 — Unique card identities without content loss

- Based on verified production `a0ef8ae` / Pages `9374ac11-8d1c-4a9a-a4c5-9deddb510ec2`.
- Reproduced complete-card insertion retaining an existing ID in the previous source. The ID plugin previously filled only missing IDs; ordinary split already generates a new ID. Historical user action cannot be inferred from the stored document alone.
- All editor transactions now enforce unique IDs, retaining the original card's ID even when a pasted copy precedes it. Transaction rekey metadata copies existing vocabulary and model-translation associations to the copy; no original entries are removed. Undo/redo retain uniqueness.
- Loading, draft recovery, backup import, cloud download and document writes repair historical duplicates deterministically. Only duplicate IDs change; every card's content, handwriting, formatting and attributes remain intact. Existing vocabulary/model-translation maps are retained and copied, not guessed or reassigned destructively. Existing timestamps are preserved so stale local text cannot outrank a newer cloud revision solely because of migration.
- Before live repair, a private named cloud version was saved through the production UI. Its downloaded backup was checked locally: 24 cards, two rekeys, exact equality of all card fields except IDs, all original associations retained and copied associations equal. Private files are excluded from Git/build output.
- Verification: 851 tests across 70 files; production build. Added regressions cover duplicate insertion before/after original, undo/redo, split, legacy repair, idempotence/collision avoidance, independent re-prep, editor persistence of associations, and cloud round-trip repair. No new diagnostics in changed runtime modules (repository has pre-existing TypeScript test errors).
- Code rollback: previous Pages deployment above. Keep repaired user content and additive association entries; do not restore an old manuscript snapshot over subsequent edits. No schema or model-service changes.
- Published source `991f2e4fdd3791f2fad9551f6158a55c18013c7a`, pushed and remote-verified on `codex/river-reprep-20261127`. Production Pages deployment `f89d38d2-9774-4901-83f4-a8f66de612c4` (https://f89d38d2.card-writer.pages.dev).
- Production index/share HTML and all referenced JS/CSS returned HTTP 200 and matched build bytes. Deployment listing confirmed Production source `991f2e4`.
- After production reload and cloud-saved status, exported the affected book again: all 24 IDs are unique; the entire book excluding card IDs and additive association entries equals the pre-release backup, including manuscript, English text, formatting, other metadata and timestamps. Every original hints/translation entry is unchanged and every rekeyed card retains matching associations. Browser verified the affected body card displays its preserved vocabulary and re-prep action. No paid model generation was invoked.
- This documentation-only follow-up records the deployed runtime source. Other already-open tabs need a refresh after their work is saved to load the prevention logic.

## 2026-11-28 — Independent English formatting

- Baseline verified against production source `991f2e4`, Pages deployment `f89d38d2-9774-4901-83f4-a8f66de612c4`.
- Original design (2026-09-23, translation-prep-design §3/§14) inherited Chinese styles to simplify strict paragraph alignment, editor state and card splitting/merging. Paragraph-count restrictions were removed on 2026-10-02; English may now also carry independent presentation.
- Add a focus-visible English toolbar: paragraph/headings, quote, note, bullet list, bold, italic, underline and strike. Native text editing retains its undo stack; trim empty selection boundaries so formatting a paragraph does not touch the preceding paragraph. Save both text and sanitized formatting on leaving the English editor.
- Store additive `enFormat` metadata bound to exact `en` text. Old documents retain inherited appearance until edited; merely opening/focusing/blurring does not rewrite them. Newer plain text from an old client takes precedence over stale format metadata. Chinese content, card identities, confirmations, hints and model translations are not migrated or replaced. No database migration or production manuscript writes.
- Carry formatting through card split/merge and JSON/HTML. Reading and newly created shares display independent English styles and inline marks. Existing public snapshots stay unchanged; plain-text exports/MCP remain plain text. Sharing uses an allowlist and excludes private metadata.
- Browser verification with a synthetic local document: English heading alongside unchanged Chinese body; list/bold persistence after reload; heading undo/redo; paragraph-boundary isolation. No model calls or real manuscript edits.
- Rollback: previous Pages deployment above. Retain additive metadata and user edits; do not restore old manuscript backups over newer work. Old clients cannot display independent formatting and may invalidate it after changing English text. Refresh saved open tabs to load this release.
- Release validation: 859 tests across 71 files passed; production build passed. No TypeScript diagnostics in changed runtime modules or new tests (repository retains pre-existing test diagnostics). Native browser regression verified that toggling the second paragraph's list leaves the preceding heading unchanged.
- Published source `fd046949ab9e4d44df2144083234ba28f16e1d13`, pushed and remote-verified on `codex/river-reprep-20261127`. Production deployment `9978440e-4db4-4976-99ec-523066cff4c9` (https://9978440e.card-writer.pages.dev).
- Verified https://river.hudiworks.com/ index/share HTML and all four referenced JS/CSS assets: HTTP 200 and exact build-byte equality. Pages listing confirms Production/main source `fd04694`. This follow-up documentation commit does not alter the deployed runtime.

## 2026-11-28 — Match English formatting to the existing selection interaction

- Baseline verified against production `fd04694` / Pages `9978440e-4db4-4976-99ec-523066cff4c9`.
- Corrects the previous release's UI mismatch: removes the English card-top text-button row. Both languages now share paragraph-format controls, icon definitions, grouping and selection-preserving activation. English formatting appears only for a non-empty English selection, beside its visible range; it follows scrolling and hides when selection collapses or leaves the field.
- Retains native English editing/undo and existing additive `enFormat` persistence. No manuscript, translation, hints, ID or database migration. Existing text and independently saved formats remain unchanged by this UI-only update.
- Hide a stale Chinese bubble when the DOM selection enters English, since native selection changes do not dispatch ProseMirror transactions. Preserve selected text while using formatting controls; quote/note/list toggles follow the existing Chinese interaction.
- Browser checks on synthetic data: Chinese-to-English selection switching shows only the applicable menu; inline formatting remains selected and persists after refresh; on a 30-paragraph card, the menu appears beside selected paragraph 20 after scrolling, and only that paragraph is bold after save/reload. No real manuscript edited for verification.
- Rollback is the baseline Pages deployment above; leave all manuscript data and format metadata intact.
- Validation: 863 tests across 72 files passed; production build passed; no diagnostics in changed runtime modules/new tests (pre-existing repository test typing errors remain).
- Published source `5ff273258c6b3ce5f94826c8048100b7559ef37e`, pushed and remote-verified on `codex/river-reprep-20261127`. Production Pages deployment `81075fe2-e43d-471c-82ec-04d871a8519b` (https://81075fe2.card-writer.pages.dev).
- Verified custom-domain index/share HTML and all referenced JS/CSS: HTTP 200 and exact local build-byte equality. Deployment listing confirms Production/main source `5ff2732`. This documentation follow-up does not change deployed runtime code.

## 2026-11-29 — Show cloud save success independently of local quota errors

- Baseline custom-domain assets match source `5ff2732` / Pages `81075fe2-e43d-471c-82ec-04d871a8519b`.
- Observed a real draft `QuotaExceededError`. The existing database sync continues independently; the current manuscript's manual save returned the cloud-success toast. The old banner masked that success with the local error.
- Show database status and local-copy status separately. After database acknowledgement, explain that the current manuscript is saved in the cloud while its local copy is unavailable. Pending/error states retain keep-open/export guidance. Label the existing database retry accurately and hide it after successful cloud save.
- No storage deletion, migration, manuscript edits, or database schema change. Preserve current drafts, translations, materials and snapshots. A full library JSON backup was downloaded privately, not committed.
- Regression covers the real book store with all local writes throwing quota errors: database failure stays pending, retry uploads the complete bilingual document and translations, and success does not falsely clear the local error. UI tests cover saved/pending/error combinations.
- Rollback: baseline Pages deployment above; retain all user data.
- Validation: all 866 tests / 72 files and production build passed. Published source `073a34f`, pushed to GitHub; Production/main deployment `824b93f3-cc51-4035-8fe7-d4aa08622a6b`. Custom-domain index and all referenced runtime JS/CSS matched the build bytes. A fresh production tab visibly progressed from saving to “已同步到云端” while separately retaining the local-copy warning. The user's existing editing tab was not refreshed or closed.

## 2026-11-29 — Recover local storage by verified oldest-snapshot cleanup

- Baseline: source `073a34f`, production Pages `824b93f3-cc51-4035-8fe7-d4aa08622a6b`.
- Add a local-save warning action that exports the current library and all old snapshots in a normal, additive-import-compatible backup. Historical manuscripts and universal boxes receive separate backup identities; existing stored data is unchanged by export.
- Flush cloud writes, then read both database tables back and compare complete current title/document/English formatting/materials/translations/metadata/boxes/cover and universal boxes. JSON object-key order is ignored; array order is retained. Failures, mismatches, account changes or edits during verification stop cleanup.
- Remove rolling snapshots oldest-first only after successful verification, retry local persistence without making another snapshot after each removal, and stop immediately when it succeeds. Retain the newest snapshot and snapshots containing cloud-missing manuscripts. Never remove draft records, deletion recovery records, the current library, login data or other storage.
- New optional snapshots account for all local storage keys and reserve at least one library's serialized size (minimum 256 Ki characters) for manuscript writes. Skip snapshots that cannot fit safely. No schema migration or changes to manuscript merge precedence.
- Tests cover failed/mismatched readback, edits/account changes, full bilingual metadata, snapshot-only manuscripts, oldest-first stop-on-success, recoverable backup export and storage headroom.
- Rollback: baseline deployment above. Preserve user backups and remaining snapshots; do not roll manuscript contents back.
- Validation: 877 tests / 73 files passed; production build passed. No TypeScript diagnostics in changed runtime modules (pre-existing repository diagnostics remain).
- Published source `1ec3e8b`, GitHub pushed; production deployment `7987ae0a-f0b7-4e19-a924-b034bdc1f02f` (https://7987ae0a.card-writer.pages.dev). Custom-domain index/share HTML and referenced assets matched build bytes.
- Production recovery: full cloud readback matched 20 current manuscripts and universal boxes. Exported all current data and six historical snapshots privately. Removed only the oldest snapshot; net freed approximately 611 KiB and local persistence succeeded. Post-cleanup export matched every field of all 20 pre-cleanup manuscripts and the universal boxes exactly. No backup data is committed.
- Existing ECR editor warning disappeared, then its saved page was reloaded onto the new runtime and returned to cloud-saved status without a local error. Screenshots and private backup files remain local. Five automatic snapshots remain from the verified cleanup operation.

## 2026-11-30 — Keep conflict revisions in history, not duplicate bookshelf documents

- Baseline production source `1ec3e8b` / Pages `7987ae0a-f0b7-4e19-a924-b034bdc1f02f`; user manuscripts are backed up privately before reconciliation.
- Track this tab's successful per-book writes independently of whole-library persistence. Timestamp-only changes and JSON object-key order no longer count as conflicting content. Partial-write/quota retries no longer create random bookshelf identities.
- Genuine conflicting revisions enter a deduplicated durable history outbox. If storage fails, retain the revision in memory, leave the original disk draft intact, and surface save failure. Cloud sync saves pending conflicts to permanent safety history before uploading the current manuscript; failed archival leaves the outbox intact and blocks that upload. Stale editor callbacks use the same route without replacing the current document or creating another manuscript.
- Add reversible “归入主稿版本历史”: preserve the main revision, store and read-verify the complete old copy in the main history, then set additive `data.archivedInto` metadata on the original copy. The original database row and content remain intact; no deletions or schema migration. The bookshelf shows one working manuscript, with archived copies available under a collapsed recovery section. Old links redirect to the chosen main manuscript; restoration removes only archive metadata.
- No automatic choice between existing conflicting manuscripts. Archive action requires a selected main document and aborts on concurrent edits/account changes or historical readback mismatch.
- Regression validation: 886 tests across 75 files passed and production build passed; changed runtime files have no TypeScript diagnostics (pre-existing repository test diagnostics remain). An initial full run encountered an existing delayed selection-toolbar timer after teardown; repeat full run passed cleanly. Synthetic browser QA verifies one visible main manuscript, recoverable archived copy, non-overwriting restoration, and explicit main selection in the archive dialog.
- Rollback: previous Pages deployment above. Retain all version history, pending outbox records and archived database rows. Old clients do not honor archive metadata and should be refreshed after safeguarding their unsaved edits.
- Published source `2fa33c7` (pushed to GitHub), Production/main Pages `c8730a06-30ca-495a-977b-cadac3928ab4` (https://c8730a06.card-writer.pages.dev). Custom-domain index/share HTML and all referenced assets matched the build exactly.
- Reconciled ECR using content chronology: the unchanged, un-suffixed manuscript contains the revised Reflection and Further Development sections and the latest English edits. Three older copies were individually saved, read-verified in its permanent version history, and reversibly archived. No manuscript rows were deleted.
- Before/after complete exports contain the same 21 document IDs. Every document's body, English, materials, translations, boxes, cover and other content fields match exactly; universal boxes match exactly. Only the three copies' archive marker and modification timestamp changed. Both pre-existing browser windows were safeguarded and refreshed onto the new runtime; each displays one working ECR entry. The ECR editor is left open on the latest main manuscript, cloud saved; its history visibly lists all three old copies. Private backups and screenshots are outside Git.

## 2026-12-07 — Reachable manuscript actions, patterned covers, boxes and language pairs

- Baseline verified against live Pages `c8730a06-30ca-495a-977b-cadac3928ab4`, source `2fa33c7`; production HTML matched the retained build. Changes use an isolated checkout.
- Book actions now render in a viewport-bounded, scrollable portal outside clipped covers. The same rename, cover, backup, archive, share, export and delete actions are available inside a manuscript. Existing delete confirmation remains.
- Covers support an optional repeated emoji pattern and size control, with live preview; changing gradient presets retains the selected pattern. Metadata round-trips through existing storage without touching manuscript text.
- Both manuscript and universal boxes open in independent modal windows, with an explicit editable name field. Universal boxes can be created from the manuscript sidebar. The redundant outline arrange dialog entry is removed; sidebar drag sorting remains.
- Each manuscript stores its source and target languages (Chinese, English, Japanese, Korean, French, German or Spanish). English-to-Chinese and other pairs use direction-aware translation prompts and labels. Existing manuscript columns remain intact. Vocabulary preparation remains Chinese-to-English; other directions support manual writing and explicitly enabled reference translation. Model responses are rejected if the originating account, manuscript, card or language pair changed. Stored reference translations carry their original language pair; old entries default to Chinese-to-English.
- Validation: full 76-file suite passed 887 tests with Node 25 / Vitest threads; final targeted run passed 38 tests including two additional portal/pattern regressions. Production build and diff check passed. No new diagnostics in changed runtime modules; pre-existing backup.ts/test TypeScript diagnostics remain. No paid model requests were used.
- Browser QA on an independent local manuscript: complete shelf/inside-book menu, gradient+emoji preview/save, manuscript box modal/rename, universal box creation within manuscript, English-to-Chinese controls and both text columns surviving reload.
- Existing production duplicates were reconciled separately through the archive UI. The current unsuffixed manuscripts are the main copies; the old Android Jenny copy's Waiting for Godot passages already exist in the main manuscript's material box, and the current Dae Jang Geum manuscript has the later ending. Both old copies were read-verified into permanent history and reversibly archived. Before/after complete exports have the same 22 IDs; all content and universal boxes are identical, with only two archive markers/timestamps changed. Private exports/screenshots are outside Git.
- Rollback: restore the baseline Pages deployment; preserve all manuscript content and additive metadata. No schema changes. Deployment ID and pushed source commit are recorded below after release.
- Published source `69e93239146b2f2d57503682f42668402ed4420b`, pushed and remote-verified on GitHub branch `codex/river-usability-20261207`. Production/main Pages deployment `6456bdd5-207d-4e38-89be-11bcc27cb54c` (`https://6456bdd5.card-writer.pages.dev`).
- Verified custom-domain index/share HTML and all four referenced JS/CSS assets: HTTP 200 and byte-for-byte equality with the build. Production browser shows the complete menu including delete outside the cover, five recoverable archived copies, and cloud-saved status. Existing editing tabs were not reloaded; only the already-saved bookshelf tab was refreshed.

## 2026-12-07 — Centered diagonal emoji patterns and visual picker

- Baseline: source `69e93239146b2f2d57503682f42668402ed4420b`, production Pages `6456bdd5-207d-4e38-89be-11bcc27cb54c`; live HTML matched the previous build before editing.
- Cover patterns use a center-anchored lattice rotated -25 degrees. Size changes keep the central emoji fixed and expand spacing evenly in every direction; resize measurement extends the lattice beyond all cover corners.
- Replace manual emoji input with a lazy-loaded visual catalog: common choices, nine categories, optional search and progressive browsing. Includes 3,655 Unicode emoji through Emoji 15.0, with source attribution and Unicode license. Existing cover metadata remains compatible; no manuscript or database migration.
- Validation: 889 tests in 76 files passed with Node 25 / Vitest threads; production build and diff check passed. Browser verified category browsing, search and selection, and center position at 24, 48 and 96 pixel spacing (less than 0.004 pixel drift). The catalog is a separate 31.4 kB gzipped lazy chunk.
- Rollback: baseline Pages deployment above; preserve existing cover metadata and user content.
- Published source `a3295ec9c72ba595e33d7f0691c5ae28e8ea5fe0`, pushed and remote-verified on GitHub branch `codex/river-centered-emoji-20261207`. Production/main deployment `46be855b-58b2-4359-a251-2fab267b050a` (`https://46be855b.card-writer.pages.dev`).
- Custom-domain index/share HTML and all five generated assets, including the lazy emoji catalog, matched local build bytes. Production browser opened the visual picker successfully; preview was closed without saving changes to any user cover.

## 2026-12-07 — Separate cover modes, multi-emoji selection and arrangements

- Baseline live assets verified against source `a3295ec9c72ba595e33d7f0691c5ae28e8ea5fe0`, deployment `46be855b-58b2-4359-a251-2fab267b050a`.
- Split cover editing into emoji and gradient modes. Emoji mode has a configurable solid background without texture/gradient and up to three distinct symbols selected visually. Gradient controls remain separate; switching modes preserves each mode's settings.
- Center-anchored diagonal, grid and staggered arrangements alternate chosen symbols; size adjustment retains the center. Legacy single-emoji covers render in emoji mode and remain editable without losing their pattern. Additive optional metadata is validated by existing backup import; no schema or content migration.
- Validation: 889 tests / 76 files passed, plus final 23-test bookshelf run after solid-background styling; production build and diff check passed. Browser verified three-symbol selection, fourth-choice limit, all arrangements, pure background, mode switching and save on a local synthetic manuscript.
- Rollback: previous Pages deployment above. Keep user cover metadata and manuscript content.
- Published source `c223be2f2f2ca4dd6645b364949b52bc5156a488`, pushed and remote-verified on `codex/river-cover-modes-20261207`. Production/main Pages `200e4bb2-60eb-4439-a2d1-2bac4fde8a26` (`https://200e4bb2.card-writer.pages.dev`). Custom-domain index/share HTML and all five generated assets matched build bytes. Browser save/reopen verified three symbols and computed solid background (`background-image: none`).

## 2026-12-07 — Compact cover editor and automatic emoji background

- Live baseline verified against `c223be2f2f2ca4dd6645b364949b52bc5156a488` / Pages `200e4bb2-60eb-4439-a2d1-2bac4fde8a26`.
- Cover dialog is capped at 620px with preview on the left, controls on the right and a separate compact action row. Below 540px it stacks with a smaller preview; controls and presets fit the available width.
- Emoji backgrounds now derive automatically from the dominant chromatic hue of the locally rendered selected symbols, using a pale solid tint. The manual background input is replaced by an automatic-color swatch. Sampling is cached, runs locally, and falls back to warm cream if canvas or chromatic pixels are unavailable. No external requests or stored manuscript changes.
- Validation: 889 tests / 76 files passed for layout, final 23 bookshelf tests passed after automatic-color change; build and diff check passed. Browser verified emoji and gradient desktop layouts, a 390px viewport without dialog horizontal overflow, and cherry blossom producing a pale pink background.
- Rollback: baseline deployment above; no schema migration.
- Published source `4404d89bdb538987d578020fa4550eba9c90922c`, pushed and remote-verified on `codex/river-compact-cover-20261207`. Production/main Pages `9845e701-1e90-4c8c-a068-f6a3d801db69` (`https://9845e701.card-writer.pages.dev`). Custom-domain index/share HTML and all five generated assets matched build bytes.

## 2026-12-07 — Cover type tabs

- Baseline live assets verified against `4404d89` / Pages `9845e701-1e90-4c8c-a068-f6a3d801db69`.
- Replace separate emoji/gradient buttons with a shared tab strip and selected underline. Add tablist/tab/tabpanel semantics, roving focus and Left/Right/Home/End keyboard switching. Existing mode settings remain intact.
- Validation: 889 tests / 76 files passed; production build and diff check passed. Browser verified visual layout and keyboard switching in both directions.
- Rollback: baseline deployment above; no data or schema changes.
- Published source `cb5bd2027aeebf48f201d552a64c490b9d4ec803`, pushed and remote-verified on `codex/river-cover-tabs-20261207`. Production/main Pages `81551cef-ab6e-4b08-b091-cd132c987d6f` (`https://81551cef.card-writer.pages.dev`). Custom-domain index/share HTML and all five generated assets matched build bytes.

## 2026-12-07 — Rich automatic and random cover colors

- Baseline live assets verified against `cb5bd20` / Pages `81551cef`.
- Random gradients now choose saturated bright, jewel and dark palettes (66–88% saturation, 22–58% lightness). Unsaved automatic covers share the same palette function with the editor, using a stable ID-derived profile. Explicitly saved gradients remain unchanged until edited/randomized.
- Emoji automatic backgrounds retain the detected dominant hue at 62% saturation / 38% lightness instead of the old 38% / 94% pastel tint. Neutral fallback is slate blue. This rendering update applies to existing emoji covers without rewriting content.
- Validation: 889 tests / 76 files passed; production build and diff check passed. Browser confirmed rose-colored cherry blossom background and a saturated green/purple randomized gradient.
- Rollback: baseline Pages deployment; no content or schema migration.
- Published source `703bfd5881e43145b8bbfd7d729104b78c3710f7`, pushed and remote-verified on `codex/river-rich-colors-20261207`. Production/main Pages `5abdc0a9-6c4a-4b14-a65b-955439877b42` (`https://5abdc0a9.card-writer.pages.dev`). Custom-domain index/share HTML and all five generated assets matched build bytes.

## 2026-12-07 — Harmonized palettes and manual emoji backgrounds

- Baseline live assets verified against `703bfd5` / Pages `5abdc0a9`.
- Replace wide hue jumps with ten curated neighboring-color gradient palettes, spanning warm, cool, bright and deeper options. Random selection and stable automatic covers share these palettes; saved gradient colors are preserved.
- Emoji recommendations normalize each symbol's contribution, ignore low-chroma/shadow pixels for hue detection, smooth adjacent hue bins and choose a matching four-color candidate set. Rank supporting colors by minimum per-symbol weighted OKLab pixel distance, with a small curated-order preference. This heuristic balances foreground separation and coordinated palettes rather than imposing a fixed dark HSL value. It is not a formal accessibility contrast guarantee.
- Restore free background color selection, add four recommended swatches and an automatic-color reset. Manual color overrides persist through the existing cover.background field and remain until explicitly reset; no schema migration. Native color input updates preview on input as well as change.
- Validation: 889 tests / 76 files passed, then 23 bookshelf tests after native input handling adjustment; build and diff check passed. Browser verified cherry blossom/mint pairing, recommended swatches, arbitrary custom color preview, save/reopen retaining the exact hex value, and return to automatic mode.
- Rollback: baseline deployment above; preserve all stored user colors and manuscript content.
- Published source `ba4782d700bb5ef22f3e76d578d4005d0502b9f0`, pushed and remote-verified on `codex/river-balanced-colors-20261207`. Production/main Pages `1157b362-673e-404b-8881-702094be1fa5` (`https://1157b362.card-writer.pages.dev`). Custom-domain index/share HTML and all five generated assets matched build bytes.
