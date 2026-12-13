# robots-simulation

Simulation models for a robot, one entry per robot; each simulator gets its own subfolder inside the entry (`mujoco/`, `gazebo/`, `isaac-sim/`, `genesis/`) holding that simulator's model files and `.rrcf`.
Every entry is its own subfolder here and contains an `info.json` that validates against [`../schema/info.schema.json`](../schema/info.schema.json).
Start from [`../schema/info.template.json`](../schema/info.template.json); the contributor guide is [Entry registry](../README.md#entry-registry).
