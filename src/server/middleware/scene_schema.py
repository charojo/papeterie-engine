"""
Scene schema validation and migration middleware.

Provides decorator to automatically validate and migrate scene data
to the latest schema version on load/save operations.
"""

import json
import logging
from functools import wraps
from pathlib import Path
from typing import Any, Callable, Dict

logger = logging.getLogger("papeterie")

SCHEMA_VERSION = "1.0.0"  # Behavior-only transform model


def ensure_base_location_behavior(layer: Dict[str, Any]) -> None:
    """
    Ensure layer has a location behavior at time_offset=0 with all transform properties.
    Migrates root-level properties into the behavior.
    """
    sprite_name = layer.get("sprite_name", "unknown")
    behaviors = layer.setdefault("behaviors", [])

    # Find existing time_offset=0 behavior
    base_location = None
    for behavior in behaviors:
        if behavior.get("type") == "location":
            t = behavior.get("time_offset")
            if t is None or t == 0:
                base_location = behavior
                break

    # Create if doesn't exist
    if base_location is None:
        base_location = {"type": "location", "time_offset": 0, "enabled": True, "interpolate": True}
        behaviors.insert(0, base_location)
        logger.debug(f"[{sprite_name}] Created base location behavior")

    # Property mappings: root_key -> behavior_key
    property_mappings = {
        "x_offset": "x",
        "y_offset": "y",
        "z_depth": "z_depth",
        "scale": "scale",
        "rotation": "rotation",
        "vertical_percent": "vertical_percent",
        "horizontal_percent": "horizontal_percent",
    }

    # Migrate root properties to behavior
    for root_key, behavior_key in property_mappings.items():
        if root_key in layer:
            root_value = layer[root_key]
            behavior_value = base_location.get(behavior_key)

            if root_value is not None:
                if behavior_value is None:
                    # Migrate to behavior
                    base_location[behavior_key] = root_value
                elif root_value != behavior_value:
                    # Conflict - keep behavior value
                    logger.warning(
                        f"[{sprite_name}] Conflict: {root_key}={root_value} vs "
                        f"behavior.{behavior_key}={behavior_value} -> keeping behavior value"
                    )

            # Always remove root property
            del layer[root_key]

    # Remove null values from behavior
    null_keys = [k for k, v in base_location.items() if v is None and k not in ["time_offset"]]
    for key in null_keys:
        del base_location[key]

    # Set defaults for missing critical properties
    if "x" not in base_location:
        base_location["x"] = 0
    if "y" not in base_location:
        base_location["y"] = 0


def migrate_scene_to_latest(scene_data: Dict[str, Any]) -> bool:
    """
    Migrate scene data to the latest schema version.

    Returns True if migration was performed, False if already up-to-date.
    """
    current_version = scene_data.get("_schema_version", "0.0.0")

    if current_version == SCHEMA_VERSION:
        return False  # Already up-to-date

    logger.info(f"Migrating scene from schema {current_version} to {SCHEMA_VERSION}")

    # Migrate all layers
    layers = scene_data.get("layers", [])
    for layer in layers:
        ensure_base_location_behavior(layer)

    # Update schema version
    scene_data["_schema_version"] = SCHEMA_VERSION

    return True


def validate_and_migrate_scene(scene_path: Path) -> Dict[str, Any]:
    """
    Load, validate, and migrate a scene file.

    Auto-saves if migration was performed.
    Returns the scene data.
    """
    if not scene_path.exists():
        raise FileNotFoundError(f"Scene config not found: {scene_path}")

    # Load scene data
    with open(scene_path, "r") as f:
        scene_data = json.load(f)

    # Migrate if needed
    migrated = migrate_scene_to_latest(scene_data)

    if migrated:
        # Save migrated data
        with open(scene_path, "w") as f:
            json.dump(scene_data, f, indent=2)
        logger.info(f"✓ Migrated and saved: {scene_path.name}")

    return scene_data


def ensure_scene_schema(func: Callable) -> Callable:
    """
    Decorator that ensures scene schema is valid before endpoint execution.

    Automatically validates and migrates scene data on access.
    Apply to any endpoint that loads or saves scene config.

    Usage:
        @router.get("/{name}/config")
        @ensure_scene_schema
        async def get_scene_config(name: str, user_assets=Depends(...)):
            ...
    """

    @wraps(func)
    async def wrapper(*args, **kwargs):
        # Extract scene name from args/kwargs
        name = kwargs.get("name") or (args[0] if args else None)

        if not name:
            # Can't validate without scene name, proceed normally
            return await func(*args, **kwargs)

        # Get user_assets dependency
        user_assets = kwargs.get("user_assets")
        if not user_assets:
            # Can't validate without assets dir, proceed normally
            return await func(*args, **kwargs)

        scenes_dir, _ = user_assets
        scene_dir = scenes_dir / name
        config_path = scene_dir / "scene.json"

        if config_path.exists():
            try:
                # Validate and migrate
                validate_and_migrate_scene(config_path)
            except Exception as e:
                logger.error(f"Scene validation failed for {name}: {e}")
                # Continue anyway - don't block on validation errors

        # Execute original endpoint
        return await func(*args, **kwargs)

    return wrapper
