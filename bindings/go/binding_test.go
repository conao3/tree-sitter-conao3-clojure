package tree_sitter_conao3_clojure_test

import (
	"testing"

	tree_sitter_conao3_clojure "github.com/conao3/tree-sitter-conao3-clojure/bindings/go"
	tree_sitter "github.com/tree-sitter/go-tree-sitter"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_conao3_clojure.Language())
	if language == nil {
		t.Errorf("Error loading Conao3Clojure grammar")
	}
}

func TestParsesReaderLiterals(t *testing.T) {
	parser := tree_sitter.NewParser()
	defer parser.Close()
	if err := parser.SetLanguage(tree_sitter.NewLanguage(tree_sitter_conao3_clojure.Language())); err != nil {
		t.Fatal(err)
	}

	tree := parser.Parse([]byte("[#(re-find #\"\\d+\" %) \"quote: \\\"42\\\"\" 1e3]"), nil)
	defer tree.Close()
	root := tree.RootNode()
	if got, want := root.ToSexp(), "(source (vector (anonymous_function (symbol) (regex) (symbol)) (string) (number)))"; got != want {
		t.Errorf("syntax tree = %s, want %s", got, want)
	}
}
