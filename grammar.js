/**
 * @file Conao3 Clojure parser
 * @author Naoya Yamashita <conao3@gmail.com>
 * @license Apache-2.0
 */

// https://clojure.org/reference/reader

// The rest of a name after its first characters. A colon must be followed by
// another name character, so it can neither repeat nor end the name.
const nameRest = /(:?[a-zA-Z0-9*+!\-_?'<>=&%$|#.\p{L}\p{M}\p{N}])*/;

// A symbol or keyword name, including any dots. A leading dot must not be
// followed by a digit, which would make it a number.
const symbolName = seq(
  choice(
    /[a-zA-Z*+!\-_'?<>=&%$|\p{L}]/,
    /\.[a-zA-Z*+!\-_'?<>=&%$|.\p{L}]/,
  ),
  nameRest,
);

// Used by keywords and by namespaced maps such as #::{:a 1}.
const autoResolve = /::/;

// Keep quotes and escapes in one token so delimiters, commas, and comments
// inside a string or regular expression do not become separate forms.
const quotedBody = /([^"\\]|\\[\s\S])*"/;

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check
module.exports = grammar({
  name: "conao3_clojure",
  extras: $ => [
    /\s/,
    ',',  // comma is ignored in Clojure
    $.comment,
  ],

  rules: {
    source: $ => repeat($._form),

    _form: $ => choice(
      $.list,
      $.vector,
      $.map,
      $.set,
      $.anonymous_function,

      $.string,
      $.regex,
      $.number,
      $.symbol,
      $.character,
      $.nil,
      $.boolean,
      $.keyword,
    ),

    list: $ => seq('(', repeat($._form), ')'),
    vector: $ => seq('[', repeat($._form), ']'),
    map: $ => seq(
      optional(seq('#', choice($.keyword, autoResolve))),
      '{',
      repeat(seq($._form, $._form)),
      '}',
    ),
    set: $ => seq('#{', repeat($._form), '}'),
    anonymous_function: $ => seq('#(', repeat($._form), ')'),

    // Symbols begin with a non-numeric character and can contain
    // alphanumeric characters and punctuation including *, +, !, -, _,
    // ', ?, <, >, =, &, %, $, and |, or any Unicode letter. # is allowed
    // after the first character, as in auto-gensyms. % also starts
    // anonymous-function arguments.
    //
    // '/' has special meaning, it can be used once in the middle
    // of a symbol to separate the namespace from the name,
    // e.g. my-namespace/foo. '/' by itself names the division
    // function.
    //
    // '.' has special meaning - it can be used one or more times
    // in the middle of a symbol to designate a fully-qualified
    // class name, e.g. java.util.BitSet, or in namespace
    // names. Symbols beginning or ending with '.' are reserved
    // by Clojure. Symbols containing / or . are said to be
    // 'qualified'.
    //
    // Symbols beginning or ending with ':' are reserved by
    // Clojure. A symbol can contain one or more non-repeating
    // ':'s.

    // Leading and trailing dots are accepted for interop forms such as
    // .method, .-field, and Constructor. in calls.
    //
    // Immediate tokens keep whitespace, commas, and comments from joining
    // separate forms into one symbol or keyword. A standalone name has a
    // higher precedence than an immediate one so that error recovery after an
    // unsupported prefix still produces a symbol.
    symbol: $ => choice(
      '/',
      '.',
      seq($._symbol, optional(choice($._qualified_name, $._array_dimension))),
    ),
    _symbol: _ => token(prec(1, symbolName)),
    _immediate_name: _ => token.immediate(symbolName),
    _qualified_name: $ => seq(
      token.immediate('/'),
      choice($._immediate_name, token.immediate('/')),
    ),
    // Array class symbols such as String/1 have one digit from 1 to 9.
    _array_dimension: _ => seq(token.immediate('/'), token.immediate(/[1-9]/)),

    // Parse the literal boundary without decoding escape sequences or
    // validating the regular expression's pattern.
    string: _ => token(seq('"', quotedBody)),
    regex: _ => token(seq('#"', quotedBody)),

    // Numbers - generally represented as per Java
    //
    // Integers can be indefinitely long and will be read as
    // Longs when in range and clojure.lang.BigInts
    // otherwise. Integers with an N suffix are always read as
    // BigInts. Octal notation is allowed with a 0 prefix, and
    // hexadecimal notation is allowed with a 0x prefix. When
    // possible, they can be specified in any base with radix
    // from 2 to 36 (see Long.parseLong()); for example 2r101010,
    // 052, 8r52, 0x2a, 36r16, and 42 are all the same Long.
    //
    // Floating point numbers are read as Doubles; with M suffix
    // they are read as BigDecimals.
    //
    // Ratios are supported, e.g. 22/7.
    //
    // Symbolic values - ##Inf, ##-Inf, and ##NaN
    number: _ => {
      const integer = /(?:0[xX][0-9a-fA-F]+|0[0-7]*|[1-9][0-9]*)[NM]?/;
      const radix = /(?:[2-9]|[12][0-9]|3[0-6])[rR][0-9a-zA-Z]+[NM]?/;
      const decimal = /(?:[0-9]+\.[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?M?/;
      const scientific = /[0-9]+[eE][+-]?[0-9]+M?/;
      const ratio = /[0-9]+\/[0-9]+/;

      return choice(
        // A sign-prefixed numeral may also match the symbol token.
        token(prec(2, seq(/[+-]?/, choice(integer, radix, decimal, scientific, ratio)))),
        '##Inf',
        '##-Inf',
        '##NaN',
      );
    },

    // Characters - preceded by a backslash: \c. \newline,
    // \space, \tab, \formfeed, \backspace, and \return yield the
    // corresponding characters. Unicode characters are
    // represented with \uNNNN as in Java. Octals are represented
    // with \oNNN.
    character: $ => choice(
      '\\newline',
      '\\space',
      '\\tab',
      '\\formfeed',
      '\\backspace',
      '\\return',
      /\\u[0-9a-fA-F]{4}/,        // Unicode characters
      /\\o[0-7]{1,3}/,            // Octal characters
      /\\./                       // Single character
    ),

    // nil Means 'nothing/no-value'- represents Java null and
    // tests logical false
    nil: _ => token(prec(1, 'nil')),

    // Booleans - true and false
    boolean: _ => choice(token(prec(1, 'true')), token(prec(1, 'false'))),

    // Keywords - Keywords are like symbols, except:
    //
    // They can and must begin with a colon, e.g. :fred.
    //
    // Like symbols, they can contain a namespace, :person/name,
    // which may contain '.'s.
    //
    // A keyword that begins with two colons is auto-resolved in
    // the current namespace to a qualified keyword:
    //
    // If the keyword is unqualified, the namespace will be the
    // current namespace. In user, ::rect is read as :user/rect.
    //
    // If the keyword is qualified, the namespace will be
    // resolved using aliases in the current namespace. In a
    // namespace where x is aliased to example, ::x/foo resolves
    // to :example/foo.
    //
    // Unlike a symbol, a keyword can have a digit right after its colons, but
    // not right after the namespace separator.
    keyword: $ => seq(
      choice(/:/, autoResolve),
      choice($._immediate_name, token.immediate(seq(/[0-9]/, nameRest))),
      optional($._qualified_name),
    ),

    // comments
    comment: $ => /(;|#!).*/,
  }
});
