#!/usr/bin/env python3
"""
Automatic scene validation and migration system.

Checks if scenes need migration based on:
1. Schema version in assets/schema_version.json
2. Modification time of migration script
3. Last migration run timestamp

Usage:
  python scripts/auto_migrate.py          # Check and migrate if needed
  python scripts/auto_migrate.py --force  # Force re-migration
"""

import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path


def get_schema_info():
    """Load schema version information."""
    schema_path = Path(__file__).parent.parent / "assets" / "schema_version.json"

    if not schema_path.exists():
        return {
            "schema_version": "0.0.0",
            "last_migration_run": None,
            "migration_script": "scripts/migrate_to_behavior_only.py",
            "scenes_migrated": [],
        }

    with open(schema_path, "r") as f:
        return json.load(f)


def save_schema_info(info):
    """Save schema version information."""
    schema_path = Path(__file__).parent.parent / "assets" / "schema_version.json"
    with open(schema_path, "w") as f:
        json.dump(info, f, indent=2)


def get_migration_script_mtime():
    """Get modification time of migration script."""
    script_path = Path(__file__).parent / "migrate_to_behavior_only.py"
    if not script_path.exists():
        return None
    return script_path.stat().st_mtime


def needs_migration(force=False):
    """
    Check if migration is needed.

    Returns: (needs_migration: bool, reason: str)
    """
    if force:
        return True, "Force flag set"

    schema_info = get_schema_info()
    last_run = schema_info.get("last_migration_run")

    if last_run is None:
        return True, "Never migrated"

    # Check if migration script is newer than last run
    script_mtime = get_migration_script_mtime()
    if script_mtime and script_mtime > last_run:
        return (
            True,
            f"Migration script updated (script: {datetime.fromtimestamp(script_mtime)}, "
            f"last run: {datetime.fromtimestamp(last_run)})",
        )

    return False, "Up to date"


def run_migration():
    """Run the migration script on all scenes."""
    script_path = Path(__file__).parent / "migrate_to_behavior_only.py"

    print("Running migration on all scenes...")
    result = subprocess.run(["python3", str(script_path), "--all"], capture_output=True, text=True)

    print(result.stdout)
    if result.stderr:
        print("STDERR:", result.stderr, file=sys.stderr)

    if result.returncode != 0:
        print(f"❌ Migration failed with exit code {result.returncode}")
        return False

    # Update schema info
    schema_info = get_schema_info()
    schema_info["last_migration_run"] = datetime.now().timestamp()

    # Find all migrated scenes
    assets_dir = Path(__file__).parent.parent / "assets" / "users"
    scene_files = list(assets_dir.glob("*/scenes/*/scene.json"))
    schema_info["scenes_migrated"] = [str(f.relative_to(assets_dir.parent)) for f in scene_files]

    save_schema_info(schema_info)

    print("\n✅ Migration complete. Updated schema_version.json")
    print(f"   Last migration: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"   Scenes tracked: {len(scene_files)}")

    return True


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Automatic scene validation and migration")
    parser.add_argument(
        "--force", action="store_true", help="Force re-migration even if up to date"
    )
    parser.add_argument("--status", action="store_true", help="Show status only, do not migrate")
    args = parser.parse_args()

    schema_info = get_schema_info()
    print(f"Schema Version: {schema_info.get('schema_version')}")

    needs_mig, reason = needs_migration(args.force)

    if args.status:
        print(f"Status: {'NEEDS MIGRATION' if needs_mig else 'UP TO DATE'}")
        print(f"Reason: {reason}")
        if schema_info.get("last_migration_run"):
            ts = schema_info["last_migration_run"]
            dt_str = datetime.fromtimestamp(ts).strftime("%Y-%m-%d %H:%M:%S")
            print(f"Last migration: {dt_str}")
        return

    if needs_mig:
        print(f"Migration needed: {reason}")
        success = run_migration()
        sys.exit(0 if success else 1)
    else:
        print(f"✅ All scenes are up to date ({reason})")
        ts = schema_info["last_migration_run"]
        dt_str = datetime.fromtimestamp(ts).strftime("%Y-%m-%d %H:%M:%S")
        print(f"   Last migration: {dt_str}")


if __name__ == "__main__":
    main()
