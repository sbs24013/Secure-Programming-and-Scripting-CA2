const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;
let db;

beforeAll(() => {
  ({ app, db } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("Profile security tests", () => {
  test("unauthenticated users cannot update a profile", async () => {
    const response = await request(app)
      .post("/profile")
      .type("form")
      .send({ name: "Unauthorised Change" });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });

  test("authenticated users can update their own profile", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent
      .post("/profile")
      .type("form")
      .send({ name: "Jane Updated" });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");

    const user = db
      .prepare("SELECT name FROM users WHERE username = ?")
      .get("jdoe");

    expect(user.name).toBe("Jane Updated");
  });

  test("empty profile names are rejected", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent
      .post("/profile")
      .type("form")
      .send({ name: " " });

    expect(response.status).toBe(400);
  });

  test("profile names longer than 100 characters are rejected", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent
      .post("/profile")
      .type("form")
      .send({ name: "A".repeat(101) });

    expect(response.status).toBe(400);
  });
});
