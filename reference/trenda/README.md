`Trenda_final.html` is the legacy Trenda build containing `const MathEngine = {`.
It generated `fixtures/legacy-tdee-golden.json`. Read-only. To check:
node tools/extract-legacy-golden.mjs reference/trenda/Trenda_final.html /tmp/check.json
then diff with fixtures/legacy-tdee-golden.json (only `generatedAt` should differ).
Never put real exported data here.
