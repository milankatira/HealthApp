#!/bin/bash

# HealthApp Icon Generator Script
# Run this script to generate all required icon sizes for iOS and Android

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ICONS_DIR="$SCRIPT_DIR/ios/HealthApp/Images.xcassets/AppIcon.appiconset"
ANDROID_DIR="$SCRIPT_DIR/android/app/src/main/res"

# Source SVG file
SOURCE_SVG="$ICONS_DIR/icon.svg"

echo "HealthApp Icon Generator"
echo "========================"

# Check if source SVG exists
if [ ! -f "$SOURCE_SVG" ]; then
    echo "Error: Source SVG not found at $SOURCE_SVG"
    exit 1
fi

# Function to generate iOS icon
generate_ios_icon() {
    local size=$1
    local output_file="$ICONS_DIR/icon-$size.png"
    
    if command -v convert &> /dev/null; then
        convert -background none -resize ${size}x${size} "$SOURCE_SVG" "$output_file"
        echo "Generated iOS icon: $output_file"
    elif command -v rsvg-convert &> /dev/null; then
        rsvg-convert -w $size -h $size "$SOURCE_SVG" > "$output_file"
        echo "Generated iOS icon: $output_file"
    else
        echo "Warning: No image conversion tool found. Creating placeholder."
        echo "Please install ImageMagick or librsvg to generate actual PNG files."
        echo "For now, creating symbolic link to SVG..."
        ln -sf icon.svg "$output_file"
    fi
}

# Function to generate Android icon
generate_android_icon() {
    local density=$1
    local size=$2
    local output_dir="$ANDROID_DIR/mipmap-$density"
    local output_file="$output_dir/ic_launcher.png"
    local output_file_round="$output_dir/ic_launcher_round.png"
    
    mkdir -p "$output_dir"
    
    if command -v convert &> /dev/null; then
        convert -background none -resize ${size}x${size} "$SOURCE_SVG" "$output_file"
        cp "$output_file" "$output_file_round"
        echo "Generated Android icon ($density): $output_file"
    elif command -v rsvg-convert &> /dev/null; then
        rsvg-convert -w $size -h $size "$SOURCE_SVG" > "$output_file"
        cp "$output_file" "$output_file_round"
        echo "Generated Android icon ($density): $output_file"
    else
        echo "Warning: No image conversion tool found."
        ln -sf icon.svg "$output_file" 2>/dev/null || true
    fi
}

# iOS Icon Sizes (pixels)
IOS_SIZES=("20" "29" "40" "58" "60" "76" "80" "87" "120" "152" "167" "180" "1024")

echo ""
echo "Generating iOS icons..."
for size in "${IOS_SIZES[@]}"; do
    generate_ios_icon "$size"
done

# Android mipmap densities
echo ""
echo "Generating Android icons..."

# mdpi: 48dp = 48px
generate_android_icon "mdpi" "48"

# hdpi: 72dp = 72px  
generate_android_icon "hdpi" "72"

# xhdpi: 96dp = 96px
generate_android_icon "xhdpi" "96"

# xxhdpi: 144dp = 144px
generate_android_icon "xxhdpi" "144"

# xxxhdpi: 192dp = 192px
generate_android_icon "xxxhdpi" "192"

echo ""
echo "Icon generation complete!"
echo ""
echo "Note: For production, use a professional icon design tool"
echo "to create properly designed PNG files with the SVG as reference."
