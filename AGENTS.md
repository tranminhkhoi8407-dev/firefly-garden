# Project working agreements

- Product: Firefly Garden / Đom Đóm. Original 2D picture-book storytelling for ages 5–7; `docs/REQUIREMENTS.md` is the acceptance map, including every bonus.
- The user authorizes incremental commits and direct pushes to `main` after each coherent, checked feature. Preserve other contributors' work and the recruiter's initial commit.
- Git author and committer MUST be the user's verified identity: `Trần Minh Khôi <tranminhkhoi8407@gmail.com>`. Verify repository-local identity before committing. Preserve the AI tools declaration; AI assistance must still be disclosed.
- Credentials belong in environment variables / ignored `.env`, never frontend bundles, logs or Git.
- User API budget: provider billing is authoritative. On 2026-12-13 the user removed the application spending ceiling: in production a book stops only on a content-rule violation, so do not reintroduce a cost ceiling that stops books. `outputs/budget-ledger.json` still records estimates. Preserve checkpoints and audio cache.
- On 2026-12-12 the user reported only $0.06 provider credit remaining. Paid calls are PAUSED via ignored `outputs/paid-api-paused.flag`. Do not remove the pause, replenish credit or run paid verification without a new explicit user instruction. Use offline tests and existing artifacts.
- Demo fixtures, static artwork and local eSpeak audio are labeled; they do not establish live AI accuracy, API quality or scored evidence. Never fabricate metrics or word timings.
- Children get large tap targets, short contextual guidance and automatic processing; diagnostics stay in the adult area. Pause, replay and back remain available.
- Perform meaningful tests, frontend build and browser checks for relevant changes. Commit/push each completed milestone rather than waiting until the entire project is finished.
