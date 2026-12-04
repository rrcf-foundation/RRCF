#!/usr/bin/env node
// registry/scripts/build-robots-json.mjs
//
// Generates registry/robots.json from registry/robots-simulation/<id>/info.json.
//
// Usage: node registry/scripts/build-robots-json.mjs [--check]
//
//   (no flag)  write registry/robots.json from registry/robots-simulation/<id>/info.json
//   --check    write nothing; exit 1 with "robots.json is out of date" if it differs
//
// Node 18+, ES module, built-ins only. Every path resolves relative to this
// file, never the current working directory. Output is deterministic: no
// timestamp, entries sorted by id, 2-space indent, trailing newline.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REGISTRY_DIR = resolve(SCRIPT_DIR, '..');
const ENTRIES_DIR = join(REGISTRY_DIR, 'robots-simulation');
const SCHEMA_PATH = join(REGISTRY_DIR, 'schema', 'info.schema.json');
const OUTPUT_PATH = join(REGISTRY_DIR, 'robots.json');

const SCHEMA_VERSION = '1.0';
const GENERATED_NOTE = 'by registry/scripts/build-robots-json.mjs - do not edit by hand';
const CATEGORY = 'robot-simulation';
const USAGE = 'usage: node registry/scripts/build-robots-json.mjs [--check]';

// Every enum, pattern and key list below is read from the schema, never hardcoded.
function loadRules() {
  const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
  const simulatorDef = schema.definitions.simulator;
  return {
    idPattern: new RegExp(schema.properties.id.pattern),
    idMaxLength: schema.properties.id.maxLength,
    categories: schema.properties.category.enum,
    sourceTypes: schema.properties.source_type.enum,
    verificationStatuses: schema.properties.verification.properties.status.enum,
    simulatorKeys: Object.keys(schema.properties.simulators.properties),
    simulatorFormats: simulatorDef.properties.format.enum,
    simulatorStatuses: simulatorDef.properties.status.enum,
  };
}

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const q = (value) => JSON.stringify(value);

// A registry path is relative to the entry folder and must not escape it.
function isRelativeInsideEntry(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (isAbsolute(value)) return false;
  return !value.split(/[\\/]/).includes('..');
}

function validateSimulators(id, entryDir, simulators, rules, errors) {
  for (const sim of Object.keys(simulators)) {
    if (!rules.simulatorKeys.includes(sim)) {
      errors.push(
        `simulators.${sim} is not an allowed simulator; allowed keys are ${rules.simulatorKeys.join(', ')}`,
      );
      continue;
    }
    const block = simulators[sim];
    if (!isObject(block)) {
      errors.push(`simulators.${sim} must be an object`);
      continue;
    }
    if (has(block, 'format') && !rules.simulatorFormats.includes(block.format)) {
      errors.push(
        `simulators.${sim}.format ${q(block.format)} is not one of the schema values: ${rules.simulatorFormats.join(', ')}`,
      );
    }
    if (has(block, 'status') && !rules.simulatorStatuses.includes(block.status)) {
      errors.push(
        `simulators.${sim}.status ${q(block.status)} is not one of the schema values: ${rules.simulatorStatuses.join(', ')}`,
      );
    }
    for (const key of ['model', 'rrcf']) {
      if (has(block, key) && !Array.isArray(block[key])) {
        errors.push(`simulators.${sim}.${key} must be an array of paths`);
      }
    }

    const paths = [];
    if (Array.isArray(block.model)) {
      block.model.forEach((value, index) =>
        paths.push({ label: `simulators.${sim}.model[${index}]`, value }),
      );
    }
    if (Array.isArray(block.rrcf)) {
      block.rrcf.forEach((value, index) =>
        paths.push({ label: `simulators.${sim}.rrcf[${index}]`, value }),
      );
    }
    if (has(block, 'entry')) paths.push({ label: `simulators.${sim}.entry`, value: block.entry });

    for (const { label, value } of paths) {
      if (!isRelativeInsideEntry(value)) {
        errors.push(
          `${label} ${q(value)} must be a path relative to robots-simulation/${id}/ (no absolute paths, no "..")`,
        );
        continue;
      }
      const absolute = join(entryDir, value);
      if (!existsSync(absolute) || !statSync(absolute).isFile()) {
        errors.push(`${label} ${q(value)} does not exist in robots-simulation/${id}/`);
      }
    }
  }
}

function validateEntry(folderId, entryDir, info, rules, errors) {
  // id
  if (!has(info, 'id')) {
    errors.push('missing required field "id"');
  } else if (typeof info.id !== 'string') {
    errors.push('id must be a string');
  } else {
    if (info.id !== folderId) {
      errors.push(`id ${q(info.id)} does not equal the entry folder name ${q(folderId)}`);
    }
    if (!rules.idPattern.test(info.id)) {
      errors.push(`id ${q(info.id)} does not match the schema pattern ${rules.idPattern}`);
    }
    if (typeof rules.idMaxLength === 'number' && info.id.length > rules.idMaxLength) {
      errors.push(`id is longer than the schema maximum of ${rules.idMaxLength} characters`);
    }
  }

  // name
  if (!has(info, 'name')) {
    errors.push('missing required field "name"');
  } else if (typeof info.name !== 'string' || info.name.trim().length === 0) {
    errors.push('name must be a non-empty string');
  }

  // category
  if (!has(info, 'category')) {
    errors.push('missing required field "category"');
  } else if (!rules.categories.includes(info.category)) {
    errors.push(
      `category ${q(info.category)} is not one of the schema values: ${rules.categories.join(', ')}`,
    );
  } else if (info.category !== CATEGORY) {
    errors.push(`category must be ${q(CATEGORY)} for a robots-simulation entry, got ${q(info.category)}`);
  }

  // source_type
  if (!has(info, 'source_type')) {
    errors.push('missing required field "source_type"');
  } else if (!rules.sourceTypes.includes(info.source_type)) {
    errors.push(
      `source_type ${q(info.source_type)} is not one of the schema values: ${rules.sourceTypes.join(', ')}`,
    );
  }

  // verification
  if (!has(info, 'verification')) {
    errors.push('missing required field "verification"');
  } else if (!isObject(info.verification)) {
    errors.push('verification must be an object');
  } else if (!has(info.verification, 'status')) {
    errors.push('missing required field "verification.status"');
  } else if (!rules.verificationStatuses.includes(info.verification.status)) {
    errors.push(
      `verification.status ${q(info.verification.status)} is not one of the schema values: ${rules.verificationStatuses.join(', ')}`,
    );
  }

  // simulators (optional, but every listed path must exist)
  if (has(info, 'simulators')) {
    if (!isObject(info.simulators)) {
      errors.push('simulators must be an object');
    } else {
      validateSimulators(folderId, entryDir, info.simulators, rules, errors);
    }
  }
}

// Build one robots.json record. Absent info.json fields are omitted, never null.
function buildRobot(id, info) {
  const prefix = `robots-simulation/${id}/`;
  const prefixed = (paths) => paths.map((path) => prefix + path);

  const robot = { id, name: info.name };
  robot.source_type = info.source_type;
  if (has(info, 'tags')) robot.tags = info.tags.slice();
  if (has(info, 'vendor')) robot.vendor = info.vendor;
  if (has(info, 'license')) robot.license = info.license;
  if (has(info, 'description')) robot.description = info.description;
  robot.verification = { status: info.verification.status };

  if (has(info, 'simulators')) {
    const simulators = {};
    for (const sim of Object.keys(info.simulators).sort()) {
      const block = info.simulators[sim];
      const record = {};
      if (has(block, 'format')) record.format = block.format;
      if (has(block, 'status')) record.status = block.status;
      if (has(block, 'entry')) record.entry = prefix + block.entry;
      if (has(block, 'model')) record.model = prefixed(block.model);
      if (has(block, 'rrcf')) record.rrcf = prefixed(block.rrcf);
      simulators[sim] = record;
    }
    robot.simulators = simulators;
  }

  return robot;
}

function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');
  const unknown = args.filter((arg) => arg !== '--check');
  if (unknown.length > 0) {
    console.log(`unknown argument(s): ${unknown.join(' ')}`);
    console.log(USAGE);
    process.exitCode = 2;
    return;
  }

  let rules;
  try {
    rules = loadRules();
  } catch (error) {
    console.log(`schema: cannot read ${SCHEMA_PATH}: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (!existsSync(ENTRIES_DIR) || !statSync(ENTRIES_DIR).isDirectory()) {
    console.log(`robots-simulation: directory not found at ${ENTRIES_DIR}`);
    process.exitCode = 1;
    return;
  }

  const folderIds = readdirSync(ENTRIES_DIR, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory() && !dirent.name.startsWith('.'))
    .map((dirent) => dirent.name)
    .filter((folderId) => existsSync(join(ENTRIES_DIR, folderId, 'info.json')))
    .sort();

  const errors = [];
  const robots = [];

  for (const folderId of folderIds) {
    const entryDir = join(ENTRIES_DIR, folderId);
    let info;
    try {
      info = JSON.parse(readFileSync(join(entryDir, 'info.json'), 'utf8'));
    } catch (error) {
      errors.push(`${folderId}: info.json cannot be parsed: ${error.message}`);
      continue;
    }
    if (!isObject(info)) {
      errors.push(`${folderId}: info.json must contain a JSON object`);
      continue;
    }

    const entryErrors = [];
    validateEntry(folderId, entryDir, info, rules, entryErrors);
    if (entryErrors.length > 0) {
      for (const message of entryErrors) errors.push(`${folderId}: ${message}`);
      continue;
    }
    robots.push(buildRobot(folderId, info));
  }

  if (errors.length > 0) {
    for (const line of errors) console.log(line);
    process.exitCode = 1;
    return;
  }

  const document = {
    schemaVersion: SCHEMA_VERSION,
    generated: GENERATED_NOTE,
    robots,
  };
  const text = `${JSON.stringify(document, null, 2)}\n`;

  if (checkOnly) {
    const current = existsSync(OUTPUT_PATH) ? readFileSync(OUTPUT_PATH, 'utf8') : null;
    if (current !== text) {
      console.log('robots.json is out of date');
      process.exitCode = 1;
      return;
    }
    console.log(`robots.json is up to date (${robots.length} robots)`);
    return;
  }

  writeFileSync(OUTPUT_PATH, text);
  console.log(`wrote registry/robots.json (${robots.length} robots)`);
}

main();

