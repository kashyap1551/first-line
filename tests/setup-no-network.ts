// No network in tests (Step 93). Every test file starts with a fetch that refuses, so a
// test that forgets to fake the AI fails loudly instead of calling a real, paid service.
// A test that needs replies puts its own fake in with vi.stubGlobal("fetch", ...).
globalThis.fetch = (async () => {
  throw new Error("No network in tests: this test must fake fetch");
}) as typeof fetch;
