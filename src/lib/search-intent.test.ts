import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogQuery, interpretSearch } from "./search-intent";

const locations = [
  { city: "Bengaluru", locality: "Indiranagar" },
  { city: "Bengaluru", locality: "New Town" },
  { city: "Pune", locality: "New Town" },
];

test("a known unambiguous area becomes a filter, while keywords remain searchable", () => {
  const result = interpretSearch(catalogQuery({ search: "Good pizza near Indiranagar" }), locations);
  assert.deepEqual(Object.fromEntries(result.applied), { search: "pizza", city: "Bengaluru", locality: "Indiranagar" });
});

test("ambiguity and existing filters preserve literal catalogue and note search", () => {
  for (const query of [
    { search: "coffee near New Town" }, { search: "quiet date night" },
    { search: "coffee near Indiranagar", city: "Pune" },
  ]) {
    const params = catalogQuery(query);
    assert.equal(interpretSearch(params, locations).applied.toString(), params.toString());
  }
  assert.equal(catalogQuery({ sorting: "createdAt:desc" }).toString(), "sort=createdAt&order=desc");
});

test("only supported commands jump to an existing recommendation or library flow", () => {
  assert.equal(interpretSearch(catalogQuery({ search: "Somewhere new for dinner" }), locations).redirect, "/recommend?mode=explore");
  assert.equal(interpretSearch(catalogQuery({ search: "Show restaurants I liked" }), locations).redirect, "/saved?filter=liked");
  assert.equal(interpretSearch(catalogQuery({ search: "what was that café I liked on Instagram?" }), locations).redirect, undefined);
});
