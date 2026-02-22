import dotenv from "dotenv";
import app from "./app.js";
import { pool } from "./config/db.js";

dotenv.config();

const PORT = Number(process.env.PORT || 5001);

const start = async () => {
  await pool.getConnection();
  app.listen(PORT, () => {
    console.log(`GBU MySQL backend running on port ${PORT}`);
  });
};

start();
