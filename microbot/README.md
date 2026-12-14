# Microbot Nexus Universe
Standalone subproject within [jtdevzero/onismeret](https://github.com/jtdevzero/onismeret).

## Open / preview
- Open `microbot/index.html` in a browser with JavaScript enabled, or run `python3 -m http.server 8000` from repository root and visit `http://localhost:8000/microbot/`.
- No build, external CDN, account, API key, or network connection is required for this foundation.
- The application deliberately does not collect journal, diagnosis, medical, or other sensitive personal information.
- The demo saves *only* goals, habits, selected values and UI theme in browser localStorage. Everything else is in-memory.

## Architecture
- `assets/app.js`: dependency-free client UI, view state, small demo catalog.
- `assets/style.css`: responsive visual theme and accessible reduced-motion defaults.
- `docs/ROADMAP.md`: scope and tracked gaps.
- `tests/smoke.mjs`: simple static integrity checks; execute with `node --test microbot/tests/smoke.mjs` from repository root.

The 43 module names are navigation slots, **not** 43 completed modules.
The initial 6 scientific entities are examples, not a validated or reviewed knowledge base.
No encrypted vault, backend, AR, 3D, mobile build, AI or production deployment is claimed.

## Boundaries
This folder owns only the Microbot project; other repository apps and generated assets are not touched.
An actual Git submodule would require a separately created remote repository and a gitlink. This folder is currently a normal tracked subproject.
