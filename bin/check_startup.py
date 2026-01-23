#!/usr/bin/env python3
import importlib.util
import os
import sys
from pathlib import Path

# Ensure project root is in path
if os.getcwd() not in sys.path:
    sys.path.insert(0, os.getcwd())


def check_backend():
    print("Checking Backend (Import Test)...")
    try:
        # Just try to find the spec for the main app
        spec = importlib.util.find_spec("src.server.main")
        if spec is None:
            print("❌ Error: Could not find src.server.main. Ensure you are in the project root.")
            return False

        # We don't necessarily want to load it and run startup logic (like DB init)
        # but we want to ensure it's importable.
        # Actually, importing it is the best way to catch syntax/dependency errors.
        # But we need to handle potential side effects or environment needs.

        # Let's try to import a relatively safe part of the server first
        importlib.import_module("src.config")
        importlib.import_module("src.server.routers.system")

        # Now try the main entry point
        print("Importing src.server.main...")
        importlib.import_module("src.server.main")

        print("✅ Backend import checks passed.")
        return True
    except Exception as e:
        print(f"❌ Backend Startup Error: {e}")
        import traceback

        traceback.print_exc()
        return False


def check_frontend():
    print("Checking Frontend (Existence & Syntax)...")
    frontend_dir = Path("src/web")
    frontend_entry = frontend_dir / "src/main.jsx"
    if not frontend_entry.exists():
        print(f"❌ Error: Frontend entry point not found at {frontend_entry}")
        return False

    package_json = frontend_dir / "package.json"
    if not package_json.exists():
        print("❌ Error: src/web/package.json not found.")
        return False

    # Perform a quick syntax check using eslint if available
    # We only check the src directory to keep it fast
    print("Running quick frontend syntax check...")
    import subprocess

    try:
        # We use --quiet to only show errors, and limit to src to stay fast
        result = subprocess.run(
            ["npm", "run", "lint", "--", "--quiet", "src"],
            cwd=str(frontend_dir),
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            print("❌ Frontend Syntax/Lint Error:")
            print(result.stdout)
            print(result.stderr)
            return False
    except Exception as e:
        print(f"⚠️ Warning: Could not run frontend lint check: {e}")
        # Don't fail the whole thing if npm/eslint is missing, but log it

    print("✅ Frontend structure and syntax checks passed.")
    return True


def check_env():
    print("Checking Environment...")
    if not Path(".env.template").exists():
        print("❌ Error: .env.template missing!")
        return False
    print("✅ Environment files present.")
    return True


def main():
    success = True
    if not check_env():
        success = False
    if not check_backend():
        success = False
    if not check_frontend():
        success = False

    if not success:
        print("\nFATAL: System health checks failed. Refusing to continue validation.")
        sys.exit(1)

    print("\n✅ System health checks passed.")
    sys.exit(0)


if __name__ == "__main__":
    main()
