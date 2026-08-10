# Ingestion inbox

Place official-source HTML, PDF, PNG, JPG or WebP notices here, then run `npm run ingest` from the project root.

The command fingerprints each file and appends an unpublished item to `data/review-queue.json`. It never changes `public/data/reviewed-notices.json`. Keep the original source file until review and provenance checks are complete. Do not place private or credential-bearing documents here.
