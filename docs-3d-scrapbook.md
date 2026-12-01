# 3D scrapbook

> Note: `blender-src/` is kept locally and is not in this repository. The paths below that point into it will not exist in a fresh clone.

Route `#scrapbook3d`, opened from My Luneura -> "View my book in 3D". The regular 2D My Luneura scrapbook is unchanged and remains the complete alternative.

## Files
- `scrapbook3d.js` - three.js view (cover, page turning, tabs, stickers, controls, customizer). The book is 3D; all saved text is real HTML projected onto the pages with a CSS matrix3d, so it is selectable and screen-reader readable. On narrow screens (<720px) the current pages are shown as normal HTML below the 3D book instead.
- `app.js` - `scrapbook3dData()` builds the sections from `scrapbookCandidates()` plus the plan (journal entries are never included), and carries the route of each item's original activity.
- `assets/3d/scrapbook-book.glb` - Blender export: Cover, BackCover, Spine, Leaf (bent in JS for page turns), Tab, Ring, Bookmark, Deco_Tape / Deco_Star / Deco_Heart / Deco_Sprig.
- `blender-src/build_scrapbook_book.py` - script that regenerates the GLB (run inside Blender); `blender-src/scrapbook-book.blend` - saved parts.
- `vendor/three/` - local three.js r185 (MIT); `index.html` has the import map. Nothing loads from a CDN.
- `backups/pre-3d-scrapbook/`, `backups/pre-3d-polish/` - files before each stage.

## Behaviour
Click the cover, press Open book, or focus the book and press Enter. Turn pages with the buttons, left/right arrow keys, swipe, or by clicking the page edges. Tabs (3D and the buttons under the book) jump to sections. Clicking a kept item opens its full text and a button to the original activity. Appearance settings are shared with the 2D book. Reduced motion (site setting or OS) removes all animation. Without WebGL a message and the plain list are shown.

Serve over http (e.g. `python3 -m http.server 3021`), not file://.
