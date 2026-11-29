const Database = require("better-sqlite3");
const fs = require("fs");
const os = require("os");
const path = require("path");
// const crypto = require("crypto");
const bcrypt = require("bcrypt");

let db;
let tempDir;
let app;

// const md5 = (value) => crypto.createHash("md5").update(value).digest("hex");

function setupTestApp() {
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

  // Ensure each test file gets a fresh Express app and database.
  const serverPath = require.resolve("../../server");
  delete require.cache[serverPath];

  ({ app } = require("../../server"));

  return { app, db };
}

function cleanupTestApp() {
  if (db) {
    db.close();
    db = null;
  }

  if (app) {
    const serverPath = require.resolve("../../server");
    delete require.cache[serverPath];
    app = null;
  }

  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }

  delete process.env.DB_PATH;
  delete process.env.JWT_SECRET;
}

module.exports = { setupTestApp, cleanupTestApp };
