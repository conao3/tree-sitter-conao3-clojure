/// <reference types="node" />

const assert = require("node:assert");
const { test } = require("node:test");

test("can load grammar", () => {
  const parser = new (require("tree-sitter"))();
  assert.doesNotThrow(() => parser.setLanguage(require("../..")));
});

test("parses reader literals", () => {
  const parser = new (require("tree-sitter"))();
  parser.setLanguage(require("../.."));
  const tree = parser.parse('[#(re-find #"\\d+" %) "quote: \\"42\\"" 1e3]');
  assert.strictEqual(
    tree.rootNode.toString(),
    "(source (vector (anonymous_function (symbol) (regex) (symbol)) (string) (number)))",
  );
});
