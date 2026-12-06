Optional. If you recover the Trenda `index.html` that contains `const MathEngine = {`, put it here (read-only) and run:
node tools/extract-legacy-golden.mjs reference/trenda/index.html /tmp/check.json
then diff with fixtures/legacy-tdee-golden.json. Never put real exported data here.
