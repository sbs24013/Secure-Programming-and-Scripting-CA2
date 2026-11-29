const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;

beforeAll(() => {
  ({ app } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("Authentication security tests", () => {
  test("valid credentials allow login", async () => {
    const response = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
    expect(response.headers["set-cookie"]).toBeDefined();
  });

  test("invalid password does not allow login", async () => {
    const response = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "wrong-password" });

    expect(response.status).toBe(302);
    expect(response.headers.location).toContain("/login");
  });

  test("unauthenticated users cannot access a protected claim", async () => {
    const response = await request(app).get("/claim/1");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });
});
