#!/usr/bin/env python3
"""
Normalize scene data by consolidating duplicate position/scale data.

Rules:
1. If a location behavior at time_offset=0 exists with the same values as root properties,
   remove the root properties (keep behavior as source of truth)
2. If root properties exist but location behavior is missing or has null values,
   move root values into the behavior
3. Remove unused/null fields from behaviors
"""

import json
import sys
from pathlib import Path


def normalize_layer(layer):
    """Normalize a single layer's data structure."""
    sprite_name = layer.get("sprite_name", "unknown")
    behaviors = layer.get("behaviors", [])

    # Find the static location behavior (time_offset=0 or undefined)
    static_location = None
    for behavior in behaviors:
        if behavior.get("type") == "location" and (
            behavior.get("time_offset") == 0 or behavior.get("time_offset") is None
        ):
            static_location = behavior
            break

    changes = []

    # Properties to check
    props_to_check = {
        "x_offset": "x",
        "y_offset": "y",
        "scale": "scale",
        "z_depth": "z_depth",
        "vertical_percent": "vertical_percent",
        "horizontal_percent": "horizontal_percent",
    }

    if static_location:
        # We have a static location behavior
        for root_prop, behavior_prop in props_to_check.items():
            root_value = layer.get(root_prop)
            behavior_value = static_location.get(behavior_prop)

            if root_value is not None and behavior_value is not None:
                # Both exist - check if they're the same
                if root_value == behavior_value:
                    # Duplicate! Remove from root
                    del layer[root_prop]
                    changes.append(f"  Removed duplicate {root_prop}={root_value}")
                else:
                    # Conflict - warn but keep behavior value as authoritative
                    changes.append(
                        f"  WARNING: Conflict - {root_prop}={root_value} "
                        f"vs behavior.{behavior_prop}={behavior_value}"
                    )
            elif root_value is not None and behavior_value is None:
                # Root has value, behavior doesn't - move to behavior
                static_location[behavior_prop] = root_value
                del layer[root_prop]
                changes.append(f"  Moved {root_prop}={root_value} to behavior.{behavior_prop}")

    # Clean up null/unused fields from behaviors
    for behavior in behaviors:
        if behavior.get("type") == "location":
            # Remove fields that are explicitly null (keep 0 and false)
            null_fields = [k for k, v in behavior.items() if v is None]
            for field in null_fields:
                if field not in ["time_offset"]:  # Don't remove time_offset even if None
                    del behavior[field]
            if null_fields and "time_offset" not in null_fields:
                changes.append(f"  Cleaned {len(null_fields)} null fields from location behavior")

    if changes:
        print(f"[{sprite_name}]")
        for change in changes:
            print(change)

    return layer


def normalize_scene(scene_path):
    """Normalize an entire scene file."""
    print(f"\nProcessing: {scene_path}")

    with open(scene_path, "r") as f:
        scene_data = json.load(f)

    layers = scene_data.get("layers", [])
    for layer in layers:
        normalize_layer(layer)

    # Write back
    with open(scene_path, "w") as f:
        json.dump(scene_data, f, indent=2)

    print(f"✓ Normalized {len(layers)} layers in {scene_path.name}")


def main():
    if len(sys.argv) > 1:
        # Process specific files
        for path in sys.argv[1:]:
            normalize_scene(Path(path))
    else:
        # Process all scene.json files in assets/users/
        assets_dir = Path(__file__).parent.parent / "assets" / "users"
        scene_files = list(assets_dir.glob("*/scenes/*/scene.json"))

        if not scene_files:
            print("No scene files found!")
            return

        print(f"Found {len(scene_files)} scene files")
        for scene_file in scene_files:
            normalize_scene(scene_file)

        print(f"\n✅ Done! Normalized {len(scene_files)} scenes")


if __name__ == "__main__":
    main()
