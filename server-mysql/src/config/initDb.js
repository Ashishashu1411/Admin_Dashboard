import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const run = async () => {
  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  const schemaPath = path.resolve(__dirname, "../../sql/schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  await rootConn.query(sql);
  await rootConn.end();
  console.log("MySQL schema initialized.");
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
