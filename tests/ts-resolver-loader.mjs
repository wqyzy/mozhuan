import path from "node:path";

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith(".") && path.extname(specifier) === "") {
      for (const extension of [".ts", ".mjs", ".js"]) {
        try {
          return await nextResolve(specifier + extension, context);
        } catch {
          // Try the next supported extension.
        }
      }
    }
    throw error;
  }
}
