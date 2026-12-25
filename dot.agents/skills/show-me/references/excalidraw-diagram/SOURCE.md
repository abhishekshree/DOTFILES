# Source

Copied from [coleam00/excalidraw-diagram-skill](https://github.com/coleam00/excalidraw-diagram-skill), checked out 2026-12-25. Use its native Excalidraw JSON element structures and rendering setup. Presentations should render those scenes directly, not imitate Excalidraw with custom SVG/CSS.

The renderer import is pinned to Excalidraw 0.17.6 because the unpinned esm.sh bundle can resolve to 0.18.x and stall on a broken generated dependency. The package version and default-export API were verified in Chromium.
