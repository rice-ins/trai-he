import type { ClientSession, Connection } from "mongoose";

let supported: Promise<boolean> | null = null;

/** MongoDB hỗ trợ transaction khi chạy replica set / sharded (Atlas luôn có); MongoDB đơn lẻ trên máy thì không */
function supportsTx(conn: Connection) {
  supported ??= conn
    .db!.admin()
    .command({ hello: 1 })
    .then((h) => Boolean(h.setName) || h.msg === "isdbgrid")
    .catch(() => false);
  return supported;
}

/**
 * Chạy nhiều lệnh ghi như 1 khối: có transaction thì tất cả cùng thành công hoặc cùng huỷ.
 * MongoDB đơn lẻ (chạy trên máy) không có transaction → chạy tuần tự, session = undefined.
 * Trong `fn`, truyền `{ session }` cho mọi lệnh ghi.
 */
export async function withTx<T>(conn: Connection, fn: (session: ClientSession | undefined) => Promise<T>): Promise<T> {
  if (!(await supportsTx(conn))) return fn(undefined);
  const session = await conn.startSession();
  try {
    return await session.withTransaction(() => fn(session));
  } finally {
    await session.endSession();
  }
}
