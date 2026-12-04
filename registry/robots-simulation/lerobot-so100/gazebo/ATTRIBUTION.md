# Attribution: SO-100 for Gazebo

`so100.urdf` and `assets/*.stl` come from [TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100),
`Simulation/SO100/` (branch `main`, fetched 2026-11-29). License: Apache License 2.0 (`LICENSE`).

Changes to `so100.urdf` for Gazebo Harmonic (the upstream file is in `../genesis/so100.urdf`):
- Link `gripper` renamed `gripper_body` (it clashed with the joint `gripper`; SDFormat names are expected to be unique). Not confirmed to be required.
- Added a fixed `world_to_base` joint so the base does not fall over.
- Removed the ROS 1 `<transmission>` blocks. Added `<dynamics damping="0.05">` on each joint.
- Added gz-sim plugins: a joint state publisher and one `JointPositionController` per joint
  (topics `/so100/<joint>/cmd_pos`, `gz.msgs.Double`, radians). Gains are estimates and are **not tuned**.
- Mesh paths are relative (`assets/...`); the consumer resolves them to absolute paths before loading.

`world.sdf` is MarsGeo's own (ground plane, sun, the robot). `__ROBOT_URI__` is replaced by the startup script.
Not yet run on a real Gazebo instance.
