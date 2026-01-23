#!/bin/bash
# run_smoke_test.sh: Runs only the E2E smoke test for fast validation.

set -e

echo "Running Frontend Smoke Test (Crash Detection)..."

# Use the E2E filter to run only the smoke test
export E2E_FILTER="smoke_test"

# Run through the standard Python wrapper which manages servers
uv run pytest -s --timeout=120 tests/validation/test_e2e_wrapper.py
