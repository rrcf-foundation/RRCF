# RRCF Adapter Registry

> **Spec reference:** v0.6 §18 — [spec/RRCF_v06_RFC_Specification.docx](../spec/RRCF_v06_RFC_Specification.docx)

The RRCF Adapter Registry is the Foundation-governed catalog of endpoint Adapters that connect RRCA to robot SDKs, ROS stacks, simulators, serial devices, and cloud robot APIs. v0.6 (§18) formalises the Adapter Registry alongside a new Unit and Licensing Registry — both are described below.

The Registry is git-backed so every addition, update, deprecation, and revocation is reviewable and version controlled. Public Registry data never contains device credentials, unit secrets, or private calibration records.

## Registry layout

```text
registry/
├── index.json                              machine-readable catalog
├── schema/
│   ├── adapter-manifest.schema.json        Registry entry schema
│   └── adapter-package-manifest.schema.json in-package manifest schema
├── adapters/
│   └── org.rrcf.ros2.generic.json          bootstrap source reference
└── README.md
```

An installable `.rrcf.adptr` package contains its own `rrcf-adapter.json` identity manifest conforming to `adapter-package-manifest.schema.json`. Its external Registry entry conforms to `adapter-manifest.schema.json` and carries publication status, distribution URL, immutable package digest, and optional signature metadata. Identity and compatibility fields present in both records MUST match; the package does not embed its own archive digest.

## Discovery flow

1. RRCA loads the robot's `.rrcf` declaration and deployment identity.
2. Deployment configuration may select an Adapter ID directly.
3. Otherwise RRCA queries a configured Registry for installable entries compatible with category, vendor/model, RRCF version, RRCA version, target platform, endpoint SDK/API version, and endpoint firmware when applicable.
4. RRCA presents or applies deployment policy when multiple candidates match.
5. RRCA downloads only `distribution.type: "package"` entries, verifies the SHA-256 digest and signature policy, then loads the package.
6. The Adapter probes the endpoint and performs final runtime compatibility checks before activation.

Registry matching is not proof that a physical unit is safe or correctly configured. Runtime probe and conformance checks remain mandatory.

## Entry states

- `experimental` — early integration; interface or behavior may change.
- `verified` — Registry review and published conformance evidence completed.
  Evidence means a `rrcf-conformance check-session` report over a real capture
  from the target endpoint, not only a passing declaration: a declaration that
  lints clean proves the file is complete, not that the robot honours it.
- `deprecated` — supported only for migration; a replacement should be used.
- `revoked` — must not be installed or activated.

A source-reference entry may be `experimental`, but it is not installable until it publishes a `.rrcf.adptr` distribution with immutable digest metadata.

## Publishing an Adapter

An Adopter submits a pull request containing:

1. One entry under `registry/adapters/<adapter-id>.json`.
2. A manifest-valid Adapter identity and compatibility declaration.
3. Source/provenance and license information.
4. For packaged releases, a `.rrcf.adptr` URL and SHA-256 digest.
5. Conformance evidence or an explicit `experimental` status.
6. A security contact or publisher contact through the referenced publisher profile when publisher profiles are introduced.

The Adapter ID uses reverse-DNS form and is stable across releases, for example:

```text
com.vendor.sdk.robot-family
org.rrcf.ros2.generic
org.rrcf.sim.isaac
```

Package versions follow semantic versioning. A package update changes `adapterVersion`; compatibility metadata must not be silently broadened after publication.

## Review requirements

Registry reviewers check:

- schema validity;
- that the referenced model declaration passes `rrcf-conformance lint` with no errors — see [conformance](../conformance/README.md);
- namespace and publisher authorization;
- model, SDK/API, RRCF, RRCA, category, and platform compatibility;
- HTTPS distribution and exact `.rrcf.adptr` naming for package entries;
- SHA-256 digest format and reproducibility evidence;
- license and source/provenance disclosure;
- no embedded credentials, secrets, or unit calibration data;
- conformance evidence appropriate to the requested status.

The Foundation may deprecate or revoke an entry for security, publisher request, incompatible behavior, or false compatibility claims. Git history remains the public audit trail.

## Private and mirrored registries

Organizations may operate private or mirrored registries using the same index and manifest schemas. RRCA implementations SHOULD allow an explicit Registry trust configuration rather than hard-coding one network location. Private registries are useful for proprietary Adapters and internal robot models.

## Unit and Licensing Registry (v0.6 §18.2)

A deployed unit MAY be registered under a licensing authority — the RRCF Foundation itself, or a local regulatory body for jurisdictions that require it (an equivalent of a vehicle licensing authority, in particular for `road_vehicle`-category units) — keyed by `unit_id` (§16.1).

A registered unit's guardrail violations (§17.6) and safety-relevant composition changes (§15.4) SHOULD be reported to its licensing authority, giving a jurisdiction the same accountability mechanism for autonomous units that already exists for licensed vehicles and drivers.

This registry is separate from the Adapter Registry above; it is operated by the certification authority (§12) and is not git-backed in this repository.

## Discovery (v0.6 §18.3)

Discovery is registry lookup, not a separate protocol:

- A controller discovers a robot's Adapter via the Adapter Registry (§18.1).
- A robot or controller discovers the Environment artifact for its current space via the `ref` it was configured with, or a local advertisement mechanism out of scope for RRCF itself.
- A licensing authority discovers a unit's compliance history via the Unit and Licensing Registry (§18.2).

RRCF does not define a new network-discovery protocol — mDNS, a fleet platform's own device list, and similar transport-level mechanisms are left to the deployment.

## Package specification

See [`.rrcf.adptr` Adapter Package Format](../architecture/adapter-package.md) and [RRCA architecture](../architecture/rrca.md).

## Entry registry

The Adapter Registry above is unchanged. This section covers the *entry registry*: a catalog organised by what an entry **is** — a robot's simulation models, a physical robot's interface files, a framework, a simulator, a tool, or an AI model.

### Naming

Ids are lowercase and hyphen-separated (`unitree-g1`). Dots are allowed for namespaced ids (`marsgeo.botler`), matching `^[a-z0-9]+(?:[.-][a-z0-9]+)*$`. The folder name equals the id, and an id is stable: a rename means a new entry.

### Folder structure

```text
registry/
├── robots-simulation/<id>/info.json    a robot's simulation models; one entry per robot
├── robots-hardware/<id>/info.json      a physical robot's interface files
├── frameworks/<id>/info.json           ROS 2, LeRobot, ...
├── simulators/<id>/info.json           mujoco, gazebo, isaac-sim, genesis, ...
├── tools/<id>/info.json                converters, viewers, validators
└── ai-models/<id>/info.json            OpenVLA, pi0, ...
```

An entry is always `registry/<category>/<id>/info.json`. A robot entry keeps one subfolder per simulator inside it — `<id>/mujoco/`, `<id>/gazebo/`, `<id>/isaac-sim/`, `<id>/genesis/` — holding that simulator's model files and its `.rrcf`.

### info.json

Required: `id`, `name`, `category`, `source_type`, `verification`. Everything else (`tags`, `vendor`, `website`, `license`, `description`, `simulators`, `files`, `notes`, `x-*` extensions) is optional, and no model, `.rrcf` or adapter file is ever mandatory. Start from `registry/schema/info.template.json`; every `info.json` must validate against `registry/schema/info.schema.json`.

### source_type

| value | meaning |
| --- | --- |
| `official-oss` | published and maintained as open source by the project or vendor itself; also add the tag `official` |
| `community-oss` | open-source implementation created by the community |
| `vendor` | vendor-controlled or proprietary |

The classification describes the registry entry itself, not the brand. Vendor models supplied to the registry are OSS by default and tagged `official`.

### File conventions

Model files keep their native extension: `.urdf`, `.xml` for MJCF, `.sdf`, `.usd`/`.usda`/`.usdc` (`.xacro` only as conversion source). Each simulator block lists its `.rrcf` declaration, whose `physical_ref` format and path must point at that simulator's model file. Adapters use `.rrcf.adptr`. List only files that exist in the entry folder.

### Robots: simulation and hardware

A robot may have both a `robots-simulation` and a `robots-hardware` entry with the same id. They are separate entries: do not assume they share files, and do not silently cross-link them.

### Verification

`unverified` (no run yet, the default), `community-verified` (a contributor reported a successful run), `verified` (registry-reviewed evidence). To claim `verified`, `evidence` must hold a link or in-repo file path to a real run on that simulator or robot, or to a `rrcf-conformance` report; a lint-clean `.rrcf` alone is not enough. `verified_by` names the person or organisation, or is `null`.

### PR rules

One pull request per entry. Follow the template, make the schema validate, and expect reviewers to check the real files, the source claims, and the testing evidence. Third-party models need the upstream `LICENSE` and an `ATTRIBUTION` note next to the files, plus accurate `source_type`, `vendor`, `website` and `license` fields.

### robots.json

`registry/robots.json` is generated from the `info.json` files of `robots-simulation`. Never edit it by hand; the build script will live at `registry/scripts/build-robots-json.mjs`.
