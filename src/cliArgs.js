// Command-line parsing for src/cli.js, kept apart so it can be tested without running the CLI.
export const DEFAULT_TYPE = "graph";

// Card options use the URL parameter names (see parseCardOptions); -i is short for --icons.
export const VALUE_FLAGS = new Set([
  "user", "theme", "type", "output", "scheme", "ide",
  "repo", "top", "lines", "years", "icons", "perline", "cols", "scale", "state", "exclude", "labels", "animate"
]);

const isFlag = (token) => token === "-i" || token === "-h" || token.startsWith("--");

// Returns { help, error, theme, type, output, query }. query holds the raw option
// values under their URL parameter names, ready for parseCardOptions().
export function parseArgs(argv) {
  const args = { theme: "mac", type: DEFAULT_TYPE, query: {} };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    const name = token === "-i" ? "icons" : token.startsWith("--") ? token.slice(2) : null;
    if (token === "--help" || token === "-h") {
      args.help = true;
    } else if (name === "color") {
      // --color on its own turns colour on; --color 0 / --color false turns it off.
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("-")) {
        args.query.color = next;
        i += 1;
      } else {
        args.query.color = "1";
      }
    } else if (VALUE_FLAGS.has(name)) {
      const next = argv[i + 1];
      // "--icons --theme ubuntu" must not read "--theme" as the icon list.
      if (next === undefined || isFlag(next)) {
        args.error ??= `Missing value for ${token}`;
      } else {
        args.query[name] = next;
        i += 1;
      }
    }
  }
  args.theme = String(args.query.theme ?? "mac").trim().toLowerCase() || "mac";
  args.type = String(args.query.type ?? DEFAULT_TYPE).trim().toLowerCase() || DEFAULT_TYPE;
  args.output = args.query.output;
  return args;
}
