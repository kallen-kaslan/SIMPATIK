# Obsolete V1.0.1 Trial Bundles

Do not deploy or distribute these local trial archives:

- `SIMPATIK-V1.0.1-release-2.zip`: obsolete; included `.venv` tooling.
- `SIMPATIK-V1.0.1-release-final.zip`: obsolete; pre-allowlist snapshot.
- `SIMPATIK-V1.0.1-release-final-2.zip`: obsolete; pre-final source snapshot.
- `SIMPATIK-V1.0.1-release-candidate-*.zip`: obsolete; superseded by current package after acceptance fixes.

Keep files only for local audit trace. Recommended deployment bundle must be generated from current source with `scripts/siapkan-release.ts`, then verified against its adjacent `.sha256` file. No trial bundle is a release approval.
