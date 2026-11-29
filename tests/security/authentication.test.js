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

  // JWP
  test("login cookie includes secure attributes", async () => {
    const response = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const cookie = response.headers["set-cookie"][0];

    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=3600/i);
  });

  test("login JWT contains an expiry timestamp", async () => {
    const response = await request(app)
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const cookie = response.headers["set-cookie"][0];
    const token = cookie.match(/token=([^;]+)/)[1];

    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );

    expect(payload.exp).toBeDefined();
    expect(payload.iat).toBeDefined();
    expect(payload.exp - payload.iat).toBe(3600);
  });
});
