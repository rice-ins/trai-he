// npm run dev:db — chạy 1 MongoDB cho máy lập trình (không cần cài MongoDB), dữ liệu lưu ở api/.data
// Địa chỉ: mongodb://127.0.0.1:27017/clb (đúng với MONGODB_URI mẫu trong .env.example). Ctrl+C để tắt.
import fs from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server";

const dbPath = new URL("../.data/", import.meta.url);
fs.mkdirSync(dbPath, { recursive: true });
const port = Number(process.env.DEV_DB_PORT ?? 27017);
const mongod = await MongoMemoryServer.create({ instance: { port, dbPath: fs.realpathSync(dbPath), storageEngine: "wiredTiger" } });
console.log(`MongoDB đang chạy: mongodb://127.0.0.1:${port}/clb`);
const stop = async () => {
  await mongod.stop({ doCleanup: false });
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
