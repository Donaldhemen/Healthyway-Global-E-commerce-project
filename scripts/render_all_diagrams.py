import os
import glob
import subprocess
import time

DIAGRAMS_SRC = "diagrams/src"
SVG_DIR = "diagrams/svg"
PNG_DIR = "diagrams/png"

puml_files = sorted(glob.glob(os.path.join(DIAGRAMS_SRC, "*.puml")))
print(f"Found {len(puml_files)} PUML diagram files to render.")

for f in puml_files:
    base = os.path.basename(f)
    name = os.path.splitext(base)[0]
    print(f"Rendering {base} to SVG and PNG...")
    
    # Render SVG
    cmd_svg = ["java", "-Djava.awt.headless=true", "-jar", "plantuml.jar", "-tsvg", f, "-o", "../svg/"]
    res_svg = subprocess.run(cmd_svg, capture_output=True, text=True)
    if res_svg.returncode != 0:
        print(f"Error rendering SVG for {base}: {res_svg.stderr}")
    else:
        print(f"  [OK] SVG -> {SVG_DIR}/{name}.svg")
        
    # Render PNG
    cmd_png = ["java", "-Djava.awt.headless=true", "-jar", "plantuml.jar", "-tpng", f, "-o", "../png/"]
    res_png = subprocess.run(cmd_png, capture_output=True, text=True)
    if res_png.returncode != 0:
        print(f"Error rendering PNG for {base}: {res_png.stderr}")
    else:
        print(f"  [OK] PNG -> {PNG_DIR}/{name}.png")

print("Rendering complete!")
