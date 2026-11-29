const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;

beforeAll(() => {
  ({ app } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("Receipt access security tests", () => {
  test("receipt endpoint currently allows unauthenticated access", async () => {
    const response = await request(app).get("/receipt?f=claim-1.txt");

    // This documents the current insecure behaviour.
    expect(response.status).toBe(200);
    expect(response.text).toContain("Sample data");
  });

  test("receipt endpoint rejects a missing filename", async () => {
    const response = await request(app).get("/receipt");

    // No filename should not return a successful receipt response.
    expect(response.status).not.toBe(200);
  });
});
