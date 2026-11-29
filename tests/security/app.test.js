const request = require("supertest");
const Database = require("better-sqlite3");
const fs = require("fs");
const os = require("os");
const path = require("path");
// const crypto = require("crypto");
const bcrypt = require("bcrypt");

let app;
let db;
let tempDir;

// const md5 = (value) => crypto.createHash("md5").update(value).digest("hex");

beforeAll(() => {
  // Create an isolated temporary database for tests.
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "meridian-test-"));
  const testDbPath = path.join(tempDir, "test-expenses.db");

  process.env.DB_PATH = testDbPath;
  process.env.JWT_SECRET = "test-only-secret-do-not-use-in-production";

  db = new Database(testDbPath);

  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      username TEXT,
      password TEXT,
      name TEXT,
      role TEXT
    );

    CREATE TABLE claims (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      merchant TEXT,
      amount REAL,
      note TEXT,
      status TEXT
    );
  `);

  const insertUser = db.prepare(`
    INSERT INTO users (username, password, name, role)
    VALUES (?, ?, ?, ?)
  `);

  // insertUser.run("jdoe", md5("password1"), "Jane Doe", "staff");
  // insertUser.run("rsmith", md5("letmein"), "Rob Smith", "staff");
  // insertUser.run("admin", md5("admin"), "System Admin", "admin");

  insertUser.run("jdoe", bcrypt.hashSync("password1", 12), "Jane Doe", "staff");

  insertUser.run(
    "rsmith",
    bcrypt.hashSync("letmein", 12),
    "Rob Smith",
    "staff",
  );

  insertUser.run(
    "admin",
    bcrypt.hashSync("admin", 12),
    "System Admin",
    "admin",
  );

  const insertClaim = db.prepare(`
    INSERT INTO claims (user_id, merchant, amount, note, status)
    VALUES (?, ?, ?, ?, 'pending')
  `);

  insertClaim.run(1, "Dublin Coach", 24.5, "Jane's travel");
  insertClaim.run(2, "Tesco", 18.2, "Rob's lunch");

  // Import the app only after setting the test environment.
  ({ app } = require("../../server"));
});

afterAll(() => {
  if (db) {
    db.close();
  }

  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  delete process.env.DB_PATH;
  delete process.env.JWT_SECRET;
});

describe("Authentication and access control", () => {
  test("valid staff credentials allow login", async () => {
    const response = await request(app).post("/login").type("form").send({
      username: "jdoe",
      password: "password1",
    });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/");
    expect(response.headers["set-cookie"]).toBeDefined();
  });

  test("invalid password does not allow login", async () => {
    const response = await request(app).post("/login").type("form").send({
      username: "jdoe",
      password: "wrong-password",
    });

    expect(response.status).toBe(302);
    expect(response.headers.location).toContain("/login");
  });

  test("unauthenticated users cannot access a claim", async () => {
    const response = await request(app).get("/claim/1");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/login");
  });
});

describe("IDOR protection", () => {
  test("staff can access their own claim", async () => {
    const agent = request.agent(app);

    await agent.post("/login").type("form").send({
      username: "jdoe",
      password: "password1",
    });

    const response = await agent.get("/claim/1");

    expect(response.status).toBe(200);
  });

  test("staff cannot access another user's claim", async () => {
    const agent = request.agent(app);

    await agent.post("/login").type("form").send({
      username: "jdoe",
      password: "password1",
    });

    const response = await agent.get("/claim/2");

    expect(response.status).toBe(404);
  });
});

describe("Role-based access control", () => {
  test("staff cannot access the admin users page", async () => {
    const agent = request.agent(app);

    await agent.post("/login").type("form").send({
      username: "jdoe",
      password: "password1",
    });

    const response = await agent.get("/admin/users");

    expect(response.status).toBe(403);
  });
});
