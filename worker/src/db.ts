// D1's read replicas (INCIDENTS #1868): Cloudflare keeps a read-only copy of the database in every region, and a read goes
// to the nearest one only through a session; every write, and any read outside a session, goes to the one primary.
// For what every visitor sees alike (comments, counts, the live list, the statistics). Never for a member's own things
// or for anything a write depends on: a replica can be a moment behind.
export function readDb(db: D1Database): D1Database {
  const s = (db as any).withSession;
  return typeof s === "function" ? s.call(db, "first-unconstrained") : db;
}
