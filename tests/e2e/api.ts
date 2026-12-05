const database = process.env.SAVORA_E2E_DATABASE;
if (!database || !/^savora_e2e_[a-f0-9]{12}$/u.test(database) || new URL(process.env.DATABASE_URL ?? "").pathname !== `/${database}`) {
  throw new Error("Start the test API with npm run test:e2e so it uses a disposable database.");
}

if (process.env.SAVORA_LIVE_GEOAPIFY !== "1") {
  process.env.GEOAPIFY_API_KEY = "browser-test";
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.hostname !== "api.geoapify.com") return fetchOriginal(input, init);
    if (url.pathname.includes("geocode")) return Response.json({ results: [{
      country_code: "in", result_type: "city", lat: 18.53, lon: 73.89,
    }] });
    return Response.json({ features: [{ properties: {
      place_id: "browser-test-pune-cafe", name: "Browser Test Coffee House", city: "Pune", suburb: "Koregaon Park",
      formatted: "4 Coffee Lane, Pune", lat: 18.576, lon: 73.89, country_code: "in", categories: ["catering.cafe"],
      datasource: { raw: { cuisine: "continental" } },
    } }] });
  };
}

await import("../../server/index");

export {};
