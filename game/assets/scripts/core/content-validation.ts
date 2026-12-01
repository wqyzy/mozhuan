export interface ContentValidationIssue {
  path: string;
  code: "invalid-id" | "duplicate-id" | "missing-version" | "non-finite-number" | "broken-reference";
  message: string;
}

export interface ContentReferenceRule {
  /** Dot path on the item, e.g. "rewards.codexId" or "modifiers". */
  path: string;
  /** Complete set of ids accepted by this reference. */
  validIds: Iterable<string>;
  /** Missing optional references are allowed; present empty values are not. */
  optional?: boolean;
}

export interface ContentValidationOptions {
  collectionName?: string;
  requireVersion?: boolean;
  references?: readonly ContentReferenceRule[];
  minimumByPath?: Readonly<Record<string, number>>;
}

export interface ContentValidationResult {
  ok: boolean;
  errors: string[];
  issues: ContentValidationIssue[];
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPath(value: unknown, path: string): unknown {
  let current = value;
  for (const segment of path.split(".")) {
    if (!isRecord(current) || !Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
    current = current[segment];
  }
  return current;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Engine-independent validation for configuration arrays. No concrete game
 * content module is imported; callers supply the reference id sets.
 */
export function validateContentCollection(
  items: readonly unknown[],
  options: ContentValidationOptions = {},
): ContentValidationResult {
  const name = options.collectionName ?? "content";
  const requireVersion = options.requireVersion ?? true;
  const issues: ContentValidationIssue[] = [];
  const references = (options.references ?? []).map((rule) => ({ ...rule, validIds: new Set(rule.validIds) }));
  const seenIds = new Set<string>();
  const add = (path: string, code: ContentValidationIssue["code"], message: string): void => {
    issues.push({ path: name + "." + path, code, message });
  };

  if (!Array.isArray(items)) {
    add("$", "invalid-id", "Expected an array.");
    return { ok: false, errors: [name + ".$: Expected an array."], issues };
  }

  items.forEach((item, index) => {
    const base = "[" + index + "]";
    if (!isRecord(item)) {
      add(base, "invalid-id", "Expected an object with a non-empty string id.");
      return;
    }
    if (typeof item.id !== "string" || item.id.length === 0 || item.id === "__proto__" || item.id === "prototype" || item.id === "constructor") {
      add(base + ".id", "invalid-id", "Expected a non-empty safe string id.");
    } else if (seenIds.has(item.id)) {
      add(base + ".id", "duplicate-id", "Duplicate id: " + item.id);
    } else {
      seenIds.add(item.id);
    }

    if (requireVersion) {
      const version = item.version;
      if ((typeof version !== "string" || version.length === 0) && !isFiniteNumber(version)) {
        add(base + ".version", "missing-version", "Expected a non-empty version string or finite number.");
      }
    }

    const visitNumbers = (value: unknown, path: string): void => {
      if (isFiniteNumber(value)) {
        const minimum = options.minimumByPath?.[path];
        if (minimum !== undefined && value < minimum) {
          add(base + "." + path, "non-finite-number", "Number must be at least " + minimum + ".");
        }
        return;
      }
      if (typeof value === "number") {
        add(base + "." + path, "non-finite-number", "Number must be finite; received " + String(value) + ".");
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((entry, entryIndex) => visitNumbers(entry, path + "[" + entryIndex + "]"));
      } else if (isRecord(value)) {
        for (const key of Object.keys(value)) visitNumbers(value[key], path ? path + "." + key : key);
      }
    };
    visitNumbers(item, "");

    for (const rule of references) {
      const raw = readPath(item, rule.path);
      if (raw === undefined || raw === null) {
        if (!rule.optional) add(base + "." + rule.path, "broken-reference", "Required reference is missing.");
        continue;
      }
      const values = Array.isArray(raw) ? raw : [raw];
      // An empty array is a complete (empty) reference list, not a broken id.
      values.forEach((reference, referenceIndex) => {
        if (typeof reference !== "string" || !rule.validIds.has(reference)) {
          const suffix = Array.isArray(raw) ? "[" + referenceIndex + "]" : "";
          add(base + "." + rule.path + suffix, "broken-reference", "Unknown reference: " + String(reference));
        }
      });
    }
  });

  const errors = issues.map((issue) => issue.path + ": " + issue.message);
  return { ok: issues.length === 0, errors, issues };
}
