# Registry scripts

- `build-robots-json.mjs` — generates `registry/robots.json` from the `info.json` files of `registry/robots-simulation/`.
- Write: `node registry/scripts/build-robots-json.mjs`
- Check (no write, exit 1 if stale): `node registry/scripts/build-robots-json.mjs --check`

It validates ids, required fields and schema enums (read from `registry/schema/info.schema.json`), and that every simulator path exists in its entry folder. Never edit `registry/robots.json` by hand; run the script and commit the result. Node 18+, no dependencies.
