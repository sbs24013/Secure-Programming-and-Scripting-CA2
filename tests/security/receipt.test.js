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
  test("unauthenticated users cannot access receipts", async () => {
    const response = await request(app).get("/receipt?f=claim-1.txt");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });

  test("authenticated users can access an allowed receipt", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/receipt?f=claim-1.txt");

    expect(response.status).toBe(200);
    expect(response.text).toContain("Sample data");
  });

  test("authenticated users cannot request path traversal filenames", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/receipt?f=..%2Fserver.js");

    expect(response.status).toBe(400);
    expect(response.text).toContain("Invalid receipt filename");
  });

  test("authenticated users cannot request an invalid filename", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/receipt?f=secret.txt");

    expect(response.status).toBe(400);
  });

  test("missing filename is rejected", async () => {
    const agent = request.agent(app);

    await agent
      .post("/login")
      .type("form")
      .send({ username: "jdoe", password: "password1" });

    const response = await agent.get("/receipt");

    expect(response.status).toBe(400);
  });
});
