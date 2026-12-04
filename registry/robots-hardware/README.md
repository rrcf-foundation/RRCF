# robots-hardware

Interface files for a physical robot — real URDF/calibration/description assets and hardware-facing declarations.
Kept separate from `robots-simulation` on purpose: a real robot may differ from its simulated twin and the two do not have to share files.
Every entry is its own subfolder here and contains an `info.json` that validates against [`../schema/info.schema.json`](../schema/info.schema.json).
See the contributor guide at [Entry registry](../README.md#entry-registry).
