# Plant Knowledge Engine v0.1 — D1 foundation

Existing Garden OS and Plant Engine are unchanged. The 196 records retain their IDs,
scientific/market names, data and legacy classification. CORE denotes the existing
classification, not a fresh scientific verification. CANDIDATE and RESEARCHED remain provisional.
Duplicate scientific names in the legacy dataset are retained for later human review.

## Deployment (free tier; no new card)
1. Resolve the existing Cloudflare Git connection warning before merging this branch.
2. In Cloudflare create a D1 database named garden-plant-knowledge. Stay on Workers Free.
3. Bind it to Pages project garden-os under variable name PLANT_KNOWLEDGE_DB (production).
4. From the Git checkout, authenticated Wrangler CLI (existing account only):
   - `wrangler d1 execute garden-plant-knowledge --remote --file=db/migrations/0001_plant_knowledge.sql`
   - `node scripts/plant-knowledge-seed.mjs > /tmp/garden-plant-seed.sql`
   - inspect the generated file, then `wrangler d1 execute garden-plant-knowledge --remote --file=/tmp/garden-plant-seed.sql`
5. Deploy Pages from main with existing settings. Visit /plant-knowledge/ and verify 196 records,
   including 16 CORE and 180 CANDIDATE. Verify /api/plant-knowledge/ returns JSON.
   POST must be rejected. Without a binding, API returns 503 and the UI explains this.

## New plant intake
Use the existing Plant Engine research feature. On the SAME Cloudflare origin,
open /plant-knowledge/ and export the device plant DB. Review names, sources, and
personal/private content before generating SQL:
`node scripts/plant-knowledge-draft-import.mjs drafts.json --reviewed-public > /tmp/reviewed.sql`
Review SQL and import via authenticated Wrangler only. Existing scientific-name
matches are skipped (not overwritten); resolve manually. The generated SQL is for
reviewed public plant information only, and marks records provisional. No public
write endpoint and no browser API key. A protected editor, revision API, and merging
research into the Plant Engine recommendation algorithm are future work.

Export regular backups with `wrangler d1 export garden-plant-knowledge --remote --output=plant-knowledge-backup.sql`.
Keep private backups outside the public repository. Personal observations, photos,
consultation cases and private notes stay on device; automatic device sync is not
implemented. R2 is not enabled.
