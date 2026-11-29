const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;

beforeAll(() => {
  ({ app } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("IDOR security tests", () => {
  test("user can access their own claim", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/claim/1");

    expect(response.status).toBe(200);
  });

  test("user cannot access another user's claim", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/claim/2");

    expect(response.status).toBe(404);
  });
});
