# Attribution — SO-ARM100 (trs_so_arm100)

Vendored from [google-deepmind/mujoco_menagerie](https://github.com/google-deepmind/mujoco_menagerie),
directory `trs_so_arm100/`, commit `da76818e269b82289eba39808e2fb91d679d6994` (`main`, fetched 2026-08-28).

Files: `scene.xml`, `so_arm100.xml`, `assets/*.stl`, `README.md`, `CHANGELOG.md`, `LICENSE`.

The MJCF model was derived by DeepMind from the publicly available URDF of the
[Standard Open Arm-100](https://github.com/TheRobotStudio/SO-ARM100) developed by
[The Robot Studio](https://www.therobotstudio.com/).

License: Apache License 2.0 (see `LICENSE` in this directory). No modifications
have been made to the vendored files.

## Model notes (see frontend25/dev-docs/MUJOCO_MODEL_IMPORT.md for detail)

- Joint names: `Rotation, Pitch, Elbow, Wrist_Pitch, Wrist_Roll, Jaw` — these do
  **not** match the SO-101 MJCF or LeRobot dataset joint names. A name/unit
  mapping lives in `so_arm100.rrcf` (`transport`/custom metadata) and in
  `MujocoViewer.tsx` (`SO_ARM100_JOINTS`).
- Joint limits follow the SO-101 **old** calibration convention (zero at full
  horizontal extension), not the "new calib" convention used by some LeRobot
  recordings. Do not replay recorded episodes into this model without checking
  which convention they were recorded under.
- `actuator forcerange` (±3.5 N·m) matches the 12V STS3215 servo rating. The
  physical SO-100/SO-101 arms use the 7.4V variant (≈1.91 N·m stall, ≈0.49 N·m
  continuous). The simulated arm is therefore stronger than the real one —
  fine for a browser demo, not fine if used as a torque-accurate digital twin.
- Gripper (`Jaw`) is a hinge joint in radians (`ctrlrange -0.174 .. 1.75`).
  LeRobot represents the gripper as a linear 0-100 range. See the unit mapping
  in `MujocoViewer.tsx`.
