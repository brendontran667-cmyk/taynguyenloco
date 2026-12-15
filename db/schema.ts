import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const records = sqliteTable(
  "entries",
  {
    id: text().primaryKey(),
    kind: text().notNull(),
    author: text().notNull(),
    ref: text().notNull().default(""),
    body: text().notNull(),
    created: integer().notNull(),
  },
  (t) => [
    index("entries_kind").on(t.kind, t.ref),
    index("entries_by_user").on(t.author, t.kind),
  ],
);
export const metrics = sqliteTable("metrics", {
  key: text().primaryKey(),
  hits: integer().notNull().default(1),
});
