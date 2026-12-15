# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/C-kamei/makefun-json-flattener/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/C-kamei/makefun-json-flattener/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Nested JSON flattener for the make.fun bounty: the least CPU time wins.
It reads a JSON array of objects from /input/<id>.in and writes a
deterministic CSV table to /output/<id>.out, one line per row.
Nested plain objects are flattened with "." keys, arrays stay as compact
JSON strings, null and missing fields are empty cells, and every unique
column name is sorted with JavaScript's default sort (UTF-16 code units).
Fields are quoted exactly when they hold a comma, a double quote, a line
feed or a carriage return; every line ends with LF, including the last.
Entry: main.ts (one line importing main.mjs), Node.js 22 standard library
only. It also reads stdin and writes stdout when no /input file exists,
so the brief's sample check works unchanged.

Method: one JSON.parse, one recursive walk per row collecting columns and
the row's flattened [name, cell] pairs (null-prototype maps, so keys like
__proto__ and constructor are safe), columns sorted once, then each row's
cells are filled by column index and joined. No locale, case folding or
numeric collation anywhere.

Checked against the kit's public examples (ex1-brief, ex2-edges,
ex3-empty, ex4-no-columns, p1-practice), all byte-for-byte matching, and
against 13 self-built hold-out cases in the hidden tests' styles (log,
wide sparse, arrays, deep nesting to 32 levels, key order with emoji and
dotted keys, long values, mixed shapes, numbers, API users, hard text,
edges), all byte-for-byte matching an independent Python reference.
Practice runs in about 0.2 s against the 3 s cap (local Node 24; the
grading runtime is Node 22).

Try make.fun: https://make.fun/r/fk5m5avs
