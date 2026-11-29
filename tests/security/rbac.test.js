const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;

beforeAll(() => {
  ({ app } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("Role-based access control tests", () => {
  test("staff cannot access admin users page", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/admin/users");

    expect(response.status).toBe(403);
  });

  test("admin can access admin users page", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "admin", password: "admin" });

    const response = await agent.get("/admin/users");

    expect(response.status).toBe(200);
  });

  test("staff cannot export claims", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/export");

    expect(response.status).toBe(403);
  });
});
