#!/usr/bin/env bash
set -euo pipefail

# Rebuilds the six canonical emotion poses as layered, recolorable SVG artwork.
# Each layer is traced independently from the approved raster reference so the
# original silhouette and small illustrative irregularities are retained.

root_dir="$(cd "$(dirname "$0")/.." && pwd)"
source_dir="$root_dir/assets/emotions"
output_dir="$root_dir/assets/character-vectors"
work_dir="$(mktemp -d)"
trap 'rm -rf "$work_dir"' EXIT
mkdir -p "$output_dir"

poses=(low okay overwhelmed anxious frustrated good)

trace_mask() {
  local source="$1" expression="$2" destination="$3"
  magick "$source" -alpha on -channel RGBA -fx "$expression" -channel A -evaluate set 100% +channel -alpha off -colorspace gray -threshold 50% -negate "$work_dir/mask.pbm"
  potrace "$work_dir/mask.pbm" --svg --flat --turdsize 2 --alphamax 1.15 --opttolerance 0.12 -o "$destination"
}

extract_paths() {
  sed -n '/<g transform=/,/<\/g>/p' "$1" |
    perl -0pe 's/<g transform="([^"]+)"\s+fill="#000000" stroke="none">/<g class="vector-layer" transform="$1">/'
}

for pose in "${poses[@]}"; do
  source="$source_dir/$pose.png"

  # Expressions operate on normalized RGBA channels. They intentionally overlap
  # slightly at antialiased boundaries; later layers restore the fine linework.
  # Nearest-palette assignment is more reliable than broad thresholds because
  # the reference deliberately uses adjacent peach tones for skin and trousers.
  hair_d='((r-.085)^2+(g-.12)^2+(b-.25)^2)'
  shirt_d='((r-.89)^2+(g-.47)^2+(b-.36)^2)'
  skin_d='((r-.975)^2+(g-.805)^2+(b-.716)^2)'
  pants_d='((r-.91)^2+(g-.664)^2+(b-.53)^2)'
  shoes_d='((r-.985)^2+(g-.88)^2+(b-.80)^2)'
  trace_mask "$source" "a>0.08 && $hair_d<$shirt_d && $hair_d<$skin_d && $hair_d<$pants_d && $hair_d<$shoes_d ? 1 : 0" "$work_dir/hair.svg"
  trace_mask "$source" "a>0.08 && $shirt_d<$hair_d && $shirt_d<$skin_d && $shirt_d<$pants_d && $shirt_d<$shoes_d ? 1 : 0" "$work_dir/shirt.svg"
  trace_mask "$source" "a>0.08 && $skin_d<$hair_d && $skin_d<$shirt_d && $skin_d<$pants_d && $skin_d<$shoes_d ? 1 : 0" "$work_dir/skin.svg"
  trace_mask "$source" "a>0.08 && $pants_d<$hair_d && $pants_d<$shirt_d && $pants_d<$skin_d && $pants_d<$shoes_d ? 1 : 0" "$work_dir/pants.svg"
  trace_mask "$source" "a>0.08 && $shoes_d<$hair_d && $shoes_d<$shirt_d && $shoes_d<$skin_d && $shoes_d<$pants_d ? 1 : 0" "$work_dir/shoes.svg"
  trace_mask "$source" 'a>0.12 && ((r<0.42 && g<0.39 && b<0.44) || (r>0.75 && g<0.43 && b<0.40)) ? 1 : 0' "$work_dir/details.svg"

  {
    printf '<svg class="luneura-character-vector pose-%s" viewBox="0 0 307 490" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg">\n' "$pose" "$pose"
    printf '<style>.hair{fill:var(--character-hair,#17284b)}.shirt{fill:var(--character-shirt,#df765b)}.skin{fill:var(--character-skin,#f7c8b2)}.pants{fill:var(--character-pants,#e6aa87)}.shoes{fill:var(--character-shoes,#fffaf3)}.details{fill:var(--character-detail,#58434b)}</style>\n'
    printf '<g class="pants">'; extract_paths "$work_dir/pants.svg"; printf '</g>\n'
    printf '<g class="shoes">'; extract_paths "$work_dir/shoes.svg"; printf '</g>\n'
    printf '<g class="shirt">'; extract_paths "$work_dir/shirt.svg"; printf '</g>\n'
    printf '<g class="skin">'; extract_paths "$work_dir/skin.svg"; printf '</g>\n'
    printf '<g class="hair">'; extract_paths "$work_dir/hair.svg"; printf '</g>\n'
    printf '<g class="details">'; extract_paths "$work_dir/details.svg"; printf '</g>\n'
    printf '</svg>\n'
  } > "$output_dir/$pose.svg"
done
