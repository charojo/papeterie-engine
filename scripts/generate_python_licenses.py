#!/usr/bin/env python3
"""
Generate license information for Python dependencies.
Outputs JSON format compatible with the frontend license viewer.
"""

import json
import subprocess
import sys
from pathlib import Path


def get_python_licenses():
    """Extract license information using pip-licenses."""
    try:
        # Find pip-licenses in the project's virtual environment
        project_root = Path(__file__).parent.parent
        venv_pip_licenses = project_root / ".venv" / "bin" / "pip-licenses"
        
        # Use venv pip-licenses if it exists, otherwise try system
        pip_licenses_cmd = str(venv_pip_licenses) if venv_pip_licenses.exists() else "pip-licenses"
        
        # Run pip-licenses with JSON output
        result = subprocess.run(
            [pip_licenses_cmd, "--format=json", "--with-urls", "--with-authors"],
            capture_output=True,
            text=True,
            check=True
        )
        
        licenses_data = json.loads(result.stdout)
        
        # Transform to match frontend format
        transformed = {}
        for pkg in licenses_data:
            name = pkg.get("Name", "unknown")
            version = pkg.get("Version", "0.0.0")
            license_type = pkg.get("License", "UNKNOWN")
            url = pkg.get("URL", "")
            author = pkg.get("Author", "")
            
            # Create key in format: name@version
            key = f"{name}@{version}"
            
            # Build entry matching frontend structure
            entry = {
                "licenses": license_type,
                "repository": url,
                "publisher": author,
                "source": "backend"
            }
            
            # Only add non-empty fields
            if not url:
                entry.pop("repository", None)
            if not author:
                entry.pop("publisher", None)
                
            transformed[key] = entry
        
        return transformed
    
    except subprocess.CalledProcessError as e:
        print(f"Error running pip-licenses: {e}", file=sys.stderr)
        print(f"stderr: {e.stderr}", file=sys.stderr)
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"Error parsing JSON output: {e}", file=sys.stderr)
        sys.exit(1)


def main():
    """Main entry point."""
    # Get project root (parent of scripts directory)
    project_root = Path(__file__).parent.parent
    output_file = project_root / "licenses" / "backend-licenses.json"
    
    print("Generating Python license information...")
    licenses = get_python_licenses()
    
    # Ensure output directory exists
    output_file.parent.mkdir(parents=True, exist_ok=True)
    
    # Write to file
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(licenses, f, indent=2, ensure_ascii=False)
    
    print(f"✓ Generated {len(licenses)} Python package licenses")
    print(f"✓ Output written to: {output_file}")


if __name__ == "__main__":
    main()
