# tree-sitter-conao3-clojure

Editors, linters, and static analysis tools need fast incremental parsing for Clojure reader forms across multiple host languages. `tree-sitter-conao3-clojure` provides the `conao3_clojure` Tree-sitter grammar (ABI 15) with a checked-in generated parser in `src/` and language bindings for C, Go, Node.js, Python, Rust, and Swift.

## Quick Start

This grammar is installed directly from GitHub or built from a local checkout. Install Node dependencies, regenerate the ABI 15 parser, and run the corpus tests:

```bash
git clone https://github.com/conao3/tree-sitter-conao3-clojure.git
cd tree-sitter-conao3-clojure
npm ci
npx tree-sitter generate --abi 15
npx tree-sitter test
```

To build and install the C shared/static library into a custom prefix:

```bash
make && make PREFIX="$HOME/.local" install
```

## Example

Parse a Clojure form from standard input using the Tree-sitter CLI:

```bash
printf '(defn greet [name] (str "Hello, " name))\n' | npx tree-sitter parse /dev/stdin
```

The CLI prints the incremental syntax tree built by the `conao3_clojure` parser, matching the grammar rules tested by `npx tree-sitter test`.

## Bindings and Layout

- **Grammar name**: `conao3_clojure` targeting Tree-sitter ABI 15.
- **Checked-in parser**: pre-generated C parser sources live under `src/` so C consumers can build directly.
- **Multi-language bindings**: includes binding scaffolding for C, Go, Node.js, Python, Rust, and Swift.
- **Scope**: provides syntax parsing for Clojure reader forms and includes test corpora (without a `queries/` directory).

## License

Licensed under the [Apache License 2.0](LICENSE).
