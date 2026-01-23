#!/usr/bin/env python3
"""
Comprehensive scene migration script: Behavior-Only Transform Model

Migrates all scenes to use ONLY location behaviors for transform properties.
Eliminates root-level transform properties that cause double-counting bugs.

NEW MODEL:
- Every sprite MUST have at least one location behavior (at time_offset=0)
- ALL transform properties live in behaviors:
  - x, y (position)
  - vertical_percent, horizontal_percent (responsive positioning)
  - z_depth, scale, rotation
- Root-level properties are removed (legacy eliminated)

MIGRATION STEPS:
1. For each sprite, find or create a location behavior at time_offset=0
2. Copy all root-level transform properties into the time_offset=0 behavior
3. Remove root-level transform properties
4. Clean up any duplicate or conflicting data
"""

import json
from pathlib import Path
from typing import Any, Dict


def ensure_base_location_behavior(layer: Dict[str, Any]) -> Dict[str, Any]:
    """
    Ensure layer has a location behavior at time_offset=0 with all transform properties.

    Returns the base location behavior (created or existing).
    """
    sprite_name = layer.get("sprite_name", "unknown")
    behaviors = layer.setdefault("behaviors", [])

    # Find existing time_offset=0 behavior
    base_location = None
    base_index = None
    for i, behavior in enumerate(behaviors):
        if behavior.get("type") == "location":
            t = behavior.get("time_offset")
            if t is None or t == 0:
                base_location = behavior
                base_index = i
                break

    # Create if doesn't exist
    if base_location is None:
        base_location = {"type": "location", "time_offset": 0, "enabled": True, "interpolate": True}
        behaviors.insert(0, base_location)
        base_index = 0
        print(f"  [{sprite_name}] Created base location behavior at time_offset=0")

    return base_location


def migrate_layer_to_behavior_only(layer: Dict[str, Any]) -> None:
    """
    Migrate a single layer to the behavior-only model.
    """
    sprite_name = layer.get("sprite_name", "unknown")
    changes = []

    # Ensure we have a base location behavior
    base_location = ensure_base_location_behavior(layer)

    # Properties to migrate (root_key -> behavior_key)
    property_mappings = {
        "x_offset": "x",
        "y_offset": "y",
        "z_depth": "z_depth",
        "scale": "scale",
        "rotation": "rotation",
        "vertical_percent": "vertical_percent",
        "horizontal_percent": "horizontal_percent",
    }

    # Migrate each property
    for root_key, behavior_key in property_mappings.items():
        root_value = layer.get(root_key)
        behavior_value = base_location.get(behavior_key)

        # Check if root property exists (even if None)
        if root_key in layer:
            if root_value is not None:
                if behavior_value is not None:
                    # Both exist - check for conflict
                    if root_value != behavior_value:
                        changes.append(
                            f"  CONFLICT: {root_key}={root_value} vs behavior.{behavior_key}={behavior_value} -> keeping behavior value"
                        )
                    else:
                        changes.append(f"  Removed duplicate {root_key}={root_value}")
                else:
                    # Only root exists - migrate to behavior
                    base_location[behavior_key] = root_value
                    changes.append(f"  Migrated {root_key}={root_value} -> behavior.{behavior_key}")
            else:
                # Root is None - just remove it
                changes.append(f"  Removed null {root_key}")

            # Always remove root property
            del layer[root_key]
        elif behavior_value is None and behavior_key in base_location:
            # Behavior has null value - remove it
            del base_location[behavior_key]
            changes.append(f"  Removed null behavior.{behavior_key}")

        # Set defaults for critical missing properties
        if behavior_key not in base_location:
            if behavior_key == "x":
                base_location["x"] = 0
                changes.append("  Set default behavior.x=0")
            elif behavior_key == "y":
                base_location["y"] = 0
                changes.append("  Set default behavior.y=0")

    # Also migrate other legacy root properties
    legacy_properties_to_remove = [
        "behavior_guidance",  # Moved to behaviors
        "vertical_anchor",  # Should be in behavior or config
    ]

    for prop in legacy_properties_to_remove:
        if prop in layer and layer[prop] is None:
            del layer[prop]
            changes.append(f"  Removed null legacy property: {prop}")

    if changes:
        print(f"[{sprite_name}]")
        for change in changes:
            print(change)


def validate_layer(layer: Dict[str, Any]) -> bool:
    """
    Validate that a layer follows the new behavior-only model.

    Returns True if valid, False otherwise.
    """
    sprite_name = layer.get("sprite_name", "unknown")
    errors = []

    # Must have behaviors
    behaviors = layer.get("behaviors", [])
    if not behaviors:
        errors.append("  ERROR: No behaviors array")
        return False

    # Must have a location behavior at time_offset=0
    has_base_location = False
    for behavior in behaviors:
        if behavior.get("type") == "location":
            t = behavior.get("time_offset")
            if t is None or t == 0:
                has_base_location = True

                # Check for required properties
                if "x" not in behavior and "y" not in behavior:
                    errors.append("  ERROR: Base location behavior missing both x and y")

                break

    if not has_base_location:
        errors.append("  ERROR: No location behavior at time_offset=0")

    # Check for lingering root properties
    forbidden_roots = ["x_offset", "y_offset", "scale", "rotation"]
    for prop in forbidden_roots:
        if prop in layer:
            errors.append(f"  ERROR: Legacy root property still exists: {prop}={layer[prop]}")

    if errors:
        print(f"[{sprite_name}] VALIDATION FAILED:")
        for error in errors:
            print(error)
        return False

    return True


def migrate_scene(scene_path: Path, validate_only: bool = False) -> bool:
    """
    Migrate an entire scene file to behavior-only model.

    Returns True if successful, False if validation failed.
    """
    print(f"\n{'Validating' if validate_only else 'Migrating'}: {scene_path}")

    with open(scene_path, "r") as f:
        scene_data = json.load(f)

    layers = scene_data.get("layers", [])

    if validate_only:
        # Validation mode
        all_valid = True
        for layer in layers:
            if not validate_layer(layer):
                all_valid = False

        if all_valid:
            print(f"✓ All {len(layers)} layers are valid")
        return all_valid
    else:
        # Migration mode
        for layer in layers:
            migrate_layer_to_behavior_only(layer)

        # Write back
        with open(scene_path, "w") as f:
            json.dump(scene_data, f, indent=2)

        print(f"✓ Migrated {len(layers)} layers in {scene_path.name}")

        # Validate after migration
        print("\nValidating migration...")
        with open(scene_path, "r") as f:
            scene_data = json.load(f)

        all_valid = True
        for layer in scene_data["layers"]:
            if not validate_layer(layer):
                all_valid = False

        return all_valid


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Migrate scenes to behavior-only transform model")
    parser.add_argument("files", nargs="*", help="Specific scene.json files to migrate")
    parser.add_argument("--validate", action="store_true", help="Validate only, do not modify")
    parser.add_argument("--all", action="store_true", help="Process all scenes in assets/users/")
    args = parser.parse_args()

    scene_files = []

    if args.files:
        scene_files = [Path(f) for f in args.files]
    elif args.all:
        assets_dir = Path(__file__).parent.parent / "assets" / "users"
        scene_files = list(assets_dir.glob("*/scenes/*/scene.json"))
    else:
        print(
            "Usage: python migrate_to_behavior_only.py [--validate] [--all] [file1.json file2.json ...]"
        )
        print("\nExamples:")
        print("  python migrate_to_behavior_only.py --all              # Migrate all scenes")
        print("  python migrate_to_behavior_only.py --validate --all   # Validate all scenes")
        print("  python migrate_to_behavior_only.py scene.json         # Migrate specific file")
        return

    if not scene_files:
        print("No scene files found!")
        return

    print(f"Found {len(scene_files)} scene file(s)")

    failed_scenes = []
    for scene_file in scene_files:
        success = migrate_scene(scene_file, validate_only=args.validate)
        if not success:
            failed_scenes.append(scene_file)

    print(f"\n{'=' * 60}")
    if failed_scenes:
        print(f"⚠️  {len(failed_scenes)} scene(s) failed validation:")
        for scene in failed_scenes:
            print(f"  - {scene}")
    else:
        print(
            f"✅ All {len(scene_files)} scene(s) {'validated' if args.validate else 'migrated'} successfully!"
        )


if __name__ == "__main__":
    main()
