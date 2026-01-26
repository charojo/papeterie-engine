# Scene Data Migration System

## Overview

The automatic migration system ensures all scene data is always up-to-date with the current schema version.

## Files

- `assets/schema_version.json` - Tracks current schema version and last migration timestamp
- `scripts/migrate_to_behavior_only.py` - Migration script that converts scenes to behavior-only model
- `scripts/auto_migrate.py` - Automatic migration checker and runner

## How It Works

1. **Schema Version Tracking**: `schema_version.json` stores:
   - Current schema version (1.0.0 = behavior-only transform model)
   - Last migration timestamp
   - List of all migrated scenes

2. **Automatic Detection**: `auto_migrate.py` checks if migration is needed by comparing:
   - Migration script modification time vs last run
   - If migration has never been run

3. **Migration**: When needed, automatically runs `migrate_to_behavior_only.py --all`

## Usage

### Check Status
```bash
python3 scripts/auto_migrate.py --status
```

### Run Migration (if needed)
```bash
python3 scripts/auto_migrate.py
```

### Force Re-migration
```bash
python3 scripts/auto_migrate.py --force
```

## Integration with Startup

The `bin/start_dev.sh` script should call `auto_migrate.py` before starting servers to ensure data is always up-to-date.

## Behavior-Only Transform Model (Schema 1.0.0)

All sprite transform properties now live ONLY in location behaviors:

**Before (Legacy)**:
```json
{
  "sprite_name": "boat",
  "x_offset": 100,
  "y_offset": 200,
  "z_depth": 5,
  "scale": 1.5,
  "behaviors": []
}
```

**After (Behavior-Only)**:
```json
{
  "sprite_name": "boat",
  "behaviors": [
    {
      "type": "location",
      "x": 100,
      "y": 200,
      "z_depth": 5,
      "scale": 1.5,
      "time_offset": 0,
      "enabled": true,
      "interpolate": true
    }
  ]
}
```

## Benefits

- ✅ Eliminates double-counting bugs
- ✅ Single source of truth for transforms
- ✅ Consistent keyframe animation for all properties
- ✅ Automatic migration on schema changes
- ✅ Every sprite guaranteed to have a base location behavior
