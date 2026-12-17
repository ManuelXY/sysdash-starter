// Tests the route handler directly: no server and no browser needed.
// POST is a plain function: Request in, Response out.
import { describe, expect, it } from "vitest";
import { POST } from "./route";

function post(body: string) {
  return POST(new Request("http://localhost/api/systems", { method: "POST", body }));
}

describe("POST /api/systems", () => {
  it.each([
    { name: "broken JSON", body: "{ not json" },
    { name: "an empty title", body: JSON.stringify({ title: "", value: 1 }) },
    { name: "a title that is only spaces", body: JSON.stringify({ title: "   ", value: 1 }) },
    { name: "a too long title", body: JSON.stringify({ title: "x".repeat(41), value: 1 }) },
    { name: "a value that is text", body: JSON.stringify({ title: "Disk", value: "x" }) },
    { name: "a value above 100", body: JSON.stringify({ title: "Disk", value: 140 }) },
    { name: "a negative value", body: JSON.stringify({ title: "Disk", value: -1 }) },
    { name: "null", body: "null" },
  ])("rejects $name with 400", async ({ body }) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    const data = (await response.json()) as { error?: unknown };
    expect(typeof data.error).toBe("string");
  });

  it("accepts a valid system, assigns an id and sets defaults", async () => {
    const response = await post(JSON.stringify({ title: "  Backup job ", value: 82 }));
    expect(response.status).toBe(201);
    const system = (await response.json()) as Record<string, unknown>;
    expect(system).toMatchObject({ title: "Backup job", value: 82, unit: "%" });
    expect(typeof system.id).toBe("string");
  });
});
