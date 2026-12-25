# tree-sitter-conao3-clojure

An incremental Tree-sitter grammar for Clojure. The grammar is named
conao3_clojure, and the generated parser is checked in for the C, Go, Node.js,
Python, Rust, and Swift bindings.

## Reader forms

The source tree contains named nodes for lists, vectors, maps (including
namespaced maps), sets, comments, keywords, and literals. Strings and regular
expressions each occupy a single node, including any escaped quotes.

The following source, for example, parses as a list containing an anonymous
function and a vector of strings:

    (map #(re-find #"\d+" %) ["value: 42" "quote: \"42\""])

The anonymous function is an anonymous_function node, its pattern is a regex
node, and argument placeholders such as %, %1, and %& are symbol nodes.

Symbols and keywords may contain dots and Unicode letters, so clojure.core,
java.util.BitSet, .method, Constructor., and x# are each one symbol node. The
namespace separator and the keyword colon must be adjacent to the name.

Quote, deref, syntax-quote, unquote, metadata, var-quote, discard, tagged
literal, and reader conditional forms have no dedicated nodes. A leading quote
character is read as part of a symbol, and the other prefixes produce ERROR
nodes.

Numeric forms including 0, 1., 1e3, and 16rff use the existing number node.
This is a structural parser, not a Clojure runtime: it does not compile regex
patterns, resolve aliases, validate each radix digit, decode escapes, or check
reader semantics such as nested anonymous functions.

## Build and test

With Node.js and a C/C++ toolchain installed, run these commands from the
repository root:

    npm ci
    npx tree-sitter generate --abi 15
    npx tree-sitter test
    npx tree-sitter parse example.clj

Regenerate the checked-in files in src/ when editing grammar.js. Use
tree-sitter test to run the local corpus, or make TS=/path/to/tree-sitter test
to select a specific CLI executable. The npm lockfile pins the development CLI.

To build the checked-in C parser, run make. To install the C library, header,
and pkg-config metadata under a chosen prefix, run:

    make PREFIX=/path/to/prefix install

The pkg-config name is tree-sitter-conao3_clojure. The generated parser uses
ABI 15, so use a Tree-sitter runtime that supports that ABI.

To test the Node.js binding, run npm test after npm ci. Rebuild the binding with
npx node-gyp rebuild when src/parser.c changes.

To test the Rust and Go bindings without network access once dependencies
are cached, run:

    cargo test --locked --offline
    GOPROXY=off GOSUMDB=off go test ./...

## License

Apache-2.0. See LICENSE.
