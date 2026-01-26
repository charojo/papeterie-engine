import os
import re
import subprocess

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS_FILE = os.path.join(BASE_DIR, "src/index.css")
SRC_DIR = os.path.join(BASE_DIR, "src")


def get_css_selectors(css_content):
    # Match classes like .btn, .btn-primary, etc.
    # We want to avoid matching inside @layer or @media directly,
    # but since we want the class names, we can just find everything starting with .
    # Regex: . followed by alphanumeric, -, _, but not starting with a number
    selectors = re.findall(r"\.([a-zA-Z_][a-zA-Z0-9\-_]*)", css_content)
    return set(selectors)


def check_usage(selector):
    # Use grep to find the selector in the src directory
    # Skip index.css itself and node_modules if it was there
    try:
        # We look for the selector as a whole word or in quotes/classNames
        # To be safe, we just search for the string.
        # Using -r (recursive), -l (files-with-matches), -q (quiet)
        # Note: we exclude index.css to avoid self-matches
        cmd = [
            "grep",
            "-rl",
            "--exclude=index.css",
            "--exclude-dir=node_modules",
            selector,
            SRC_DIR,
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        files = result.stdout.strip().split("\n")
        return [f for f in files if f]
    except Exception as e:
        print(f"Error checking {selector}: {e}")
        return []


def main():
    if not os.path.exists(CSS_FILE):
        print(f"CSS file not found: {CSS_FILE}")
        return

    with open(CSS_FILE, "r") as f:
        content = f.read()

    selectors = get_css_selectors(content)
    print(f"Found {len(selectors)} unique class selectors in index.css")

    unused = []
    used_count = 0

    # Sort selectors to process them predictably
    sorted_selectors = sorted(list(selectors))

    for i, selector in enumerate(sorted_selectors):
        if i % 50 == 0 and i > 0:
            print(f"Processed {i}/{len(sorted_selectors)} selectors...")

        usage = check_usage(selector)
        if not usage:
            unused.append(selector)
        else:
            used_count += 1

    print("\n--- Audit Results ---")
    print(f"Total Unique Selectors: {len(selectors)}")
    print(f"Used: {used_count}")
    print(f"Potentially Unused: {len(unused)}")

    if unused:
        print("\nPotentially Unused Classes:")
        for u in sorted(unused):
            print(f"  - {u}")

        # Write to a log file as well
        log_path = os.path.join(BASE_DIR, "unused_css.log")
        with open(log_path, "w") as f:
            f.write("Potentially Unused CSS Classes in index.css\n")
            f.write("===========================================\n\n")
            for u in sorted(unused):
                f.write(f"{u}\n")
        print(f"\nFull list written to {log_path}")


if __name__ == "__main__":
    main()
