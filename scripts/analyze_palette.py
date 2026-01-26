import re
import sys

# Configuration
MAX_BG_COLORS = 15
MAX_TEXT_COLORS = 15
MAX_FONT_SIZES = 10

CSS_FILE_PATH = "src/web/src/index.css"


def parse_css_file(file_path):
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
            return content
    except FileNotFoundError:
        print(f"Error: File not found at {file_path}")
        sys.exit(1)


def extract_variables(content, prefix):
    # Regex to find --prefix-...: value;
    # We want to capture the full variable name
    pattern = re.compile(r"(--" + re.escape(prefix) + r"[\w-]+):\s*([^;]+);")
    matches = pattern.findall(content)

    # Use a set to store unique variable names to handle duplicates across themes if desired,
    # or list to count all definitions.
    # The requirement is likely about the *number of distinct roles* or *values*.
    # Let's count distinct Variable Names defined.
    unique_vars = set(variable for variable, value in matches)
    return unique_vars


def extract_font_sizes(content):
    # Regex for font-size in :root or similar blocks.
    # We look for font-size: ...;
    pattern = re.compile(r"font-size:\s*([^;]+);")
    matches = pattern.findall(content)
    unique_sizes = set(matches)
    return unique_sizes


def main():
    print(f"Analyzing CSS Palette in {CSS_FILE_PATH}...")

    content = parse_css_file(CSS_FILE_PATH)

    # 1. Background Colors (--color-bg-*)
    bg_colors = extract_variables(content, "color-bg")
    print(f"\nBackground Colors Found ({len(bg_colors)}):")
    for c in sorted(bg_colors):
        print(f"  - {c}")

    if len(bg_colors) > MAX_BG_COLORS:
        print(f"❌ FAIL: Too many background colors! Found {len(bg_colors)}, Max {MAX_BG_COLORS}")
        sys.exit(1)
    else:
        print("✅ PASS: Background color count within limits.")

    # 2. Text Colors (--color-text-*)
    text_colors = extract_variables(content, "color-text")
    print(f"\nText Colors Found ({len(text_colors)}):")
    for c in sorted(text_colors):
        print(f"  - {c}")

    if len(text_colors) > MAX_TEXT_COLORS:
        print(f"❌ FAIL: Too many text colors! Found {len(text_colors)}, Max {MAX_TEXT_COLORS}")
        sys.exit(1)
    else:
        print("✅ PASS: Text color count within limits.")

    # 3. Font Sizes
    # This is a bit looser as font-size might appear in many places.
    # We specifically look for "root" level definitions or consistent tokens.
    # However, strict extraction of ALL font-size declarations is a good "Safe CSS" check
    # to ensure we aren't using random pixel values everywhere.

    # Only check :root or Design Token layers ideally, but global grep is safer for "Safe CSS"
    font_sizes = extract_font_sizes(content)
    print(f"\nUnique Font Sizes Found ({len(font_sizes)}):")
    for s in sorted(font_sizes):
        print(f"  - {s}")

    if len(font_sizes) > MAX_FONT_SIZES:
        print(f"❌ FAIL: Too many unique font sizes! Found {len(font_sizes)}, Max {MAX_FONT_SIZES}")
        sys.exit(1)
    else:
        print("✅ PASS: Font size count within limits.")

    print("\nOverall Palette Analysis: PASS")


if __name__ == "__main__":
    main()
