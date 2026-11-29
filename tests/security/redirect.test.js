const request = require("supertest");
const { setupTestApp, cleanupTestApp } = require("./test-setup");

let app;

beforeAll(() => {
  ({ app } = setupTestApp());
});

afterAll(() => {
  cleanupTestApp();
});

describe("Open Redirect security tests", () => {
  test("redirects to the home page when no destination is provided", async () => {
    const response = await request(app).get("/go");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
  });

  test("allows a relative internal path", async () => {
    const response = await request(app).get("/go?next=%2Flogin");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });

  // test("blocks an external absolute URL", async () => {
  //   const response = await request(app).get(
  //     "/go?next=https%3A%2F%2Fexample.com",
  //   );

  //   expect(response.headers.location).not.toBe("https://example.com");
  // });

  test("blocks an external absolute URL", async () => {
    const response = await request(app).get(
      "/go?next=https%3A%2F%2Fexample.com",
    );

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
  });

  // test("blocks a protocol-relative external URL", async () => {
  //   const response = await request(app).get("/go?next=%2F%2Fexample.com");

  //   expect(response.headers.location).not.toContain("//example.com");
  // });

  test("blocks a protocol-relative external URL", async () => {
    const response = await request(app).get("/go?next=%2F%2Fexample.com");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
  });
});
