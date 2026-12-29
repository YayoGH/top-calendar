import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BETO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const TABLES = ["profiles", "calendars", "events", "tasks"];

let db: PGlite;

/** Runs SQL the way Supabase's API does: with the caller's role and user id. */
async function as<T>(user: string | null, sql: string, params: unknown[] = [], isDemo = false) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ is_anonymous: isDemo }),
    ]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
const calendarOf = async (user: string) =>
  (await as<{ id: string }>(user, "select id from calendars"))[0].id;

beforeAll(async () => {
  db = new PGlite();
  // The parts of Supabase the migrations rely on, with its permissive default grants.
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (
      id uuid primary key, raw_user_meta_data jsonb,
      is_anonymous boolean not null default false, created_at timestamptz default now()
    );
    create function auth.jwt() returns jsonb language sql stable as
      $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create schema cron;
    create table cron.job (name text, schedule text, command text);
    create function cron.schedule(text, text, text) returns void language sql as
      $$ insert into cron.job values ($1, $2, $3) $$;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  for (const file of readdirSync("supabase/migrations").sort()) {
    const sql = readFileSync(`supabase/migrations/${file}`, "utf8");
    // PGlite has no pg_cron; the stub above records the jobs instead.
    await db.exec(sql.replace("create extension if not exists pg_cron;", ""));
  }
  await db.query("insert into auth.users (id, raw_user_meta_data) values ($1, '{}'), ($2, '{}')", [ANA, BETO]);
  await as(
    ANA,
    `insert into events (calendar_id, title, start_date, end_date, rrule)
     values ($1, 'Secreto', '2026-01-05', '2026-01-05', 'FREQ=WEEKLY;INTERVAL=1')`,
    [await calendarOf(ANA)],
  );
  await as(ANA, "insert into tasks (title) values ('Privada')");
}, 60_000);

describe("row level security", () => {
  it.each(TABLES)("%s shows each user only their own rows", async (table) => {
    const owner = table === "profiles" ? "id" : "user_id";
    const ana = await as<Record<string, string>>(ANA, `select * from ${table}`);
    expect(ana.length).toBeGreaterThan(0);
    expect(ana.every((row) => row[owner] === ANA)).toBe(true);
    const beto = await as<Record<string, string>>(BETO, `select * from ${table}`);
    expect(beto.some((row) => row[owner] === ANA)).toBe(false);
  });

  it.each(TABLES)("%s is closed to visitors", async (table) => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  it("does not let a user change or delete someone else's rows", async () => {
    expect(await as(BETO, "update events set title = 'x' returning id")).toEqual([]);
    expect(await as(BETO, "delete from events returning id")).toEqual([]);
    expect(await as(BETO, "delete from tasks returning id")).toEqual([]);
    expect(await as(ANA, "select title from events")).toEqual([{ title: "Secreto" }]);
  });

  it("does not let a user write as someone else or into their calendar", async () => {
    const insert = "insert into tasks (user_id, title) values ($1, 'x')";
    await expect(as(BETO, insert, [ANA])).rejects.toThrow(/row-level security/);
    await expect(as(BETO, "update tasks set user_id = $1", [ANA])).resolves.toEqual([]);
    await expect(
      as(
        BETO,
        "insert into events (calendar_id, title, start_date, end_date) values ($1, 'x', '2026-01-01', '2026-01-01')",
        [await calendarOf(ANA)],
      ),
    ).rejects.toThrow(/foreign key/);
  });
});

describe("replace_event_occurrence", () => {
  const call = "select replace_event_occurrence($1, '2026-01-12', $2)";
  const replacement = async (over = {}) => ({
    calendar_id: await calendarOf(ANA),
    title: "Movido",
    description: "",
    location: "",
    start_date: "2026-01-13",
    end_date: "2026-01-13",
    ...over,
  });
  const seriesId = async () =>
    (await as<{ id: string }>(ANA, "select id from events where rrule is not null"))[0].id;

  it("cannot touch someone else's series", async () => {
    await expect(as(BETO, call, [await seriesId(), await replacement()])).rejects.toThrow(/not found/);
  });

  it("keeps the occurrence when the replacement is invalid", async () => {
    await expect(as(ANA, call, [await seriesId(), await replacement({ title: "" })])).rejects.toThrow();
    expect(await as(ANA, "select cardinality(excluded_dates) n from events")).toEqual([{ n: 0 }]);
  });

  it("excludes the date and adds a standalone event", async () => {
    await as(ANA, call, [await seriesId(), await replacement()]);
    expect(
      await as(ANA, "select title, rrule, excluded_dates::text x from events order by title"),
    ).toEqual([
      { title: "Movido", rrule: null, x: "{}" },
      { title: "Secreto", rrule: "FREQ=WEEKLY;INTERVAL=1", x: "{2026-01-12}" },
    ]);
  });
});

describe("delete_own_account", () => {
  const CARLA = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const call = "select delete_own_account()";

  it("deletes only the caller, with everything they created", async () => {
    await db.query("insert into auth.users (id, raw_user_meta_data) values ($1, '{}')", [CARLA]);
    await as(CARLA, "insert into tasks (title) values ('De Carla')");
    await as(CARLA, call);
    for (const table of TABLES) {
      const owner = table === "profiles" ? "id" : "user_id";
      const { rows } = await db.query<Record<string, string>>(`select ${owner} as owner from ${table}`);
      expect(rows.some((row) => row.owner === CARLA)).toBe(false);
      expect(rows.some((row) => row.owner === ANA)).toBe(true);
    }
    await expect(as(CARLA, call)).rejects.toThrow("no account to delete");
  });

  it("is closed to visitors", async () => {
    await expect(as(null, call)).rejects.toThrow(/permission denied/);
  });
});

describe("demo accounts", () => {
  const fill = "insert into tasks (title) select 'x' from generate_series(1, $1::int)";

  it("limits how much a demo can store, but not a real account", async () => {
    await expect(as(BETO, fill, [101], true)).rejects.toThrow(/demo limit/);
    await as(BETO, fill, [100], true);
    await expect(as(BETO, fill, [1], true)).rejects.toThrow(/demo limit/);
    await as(BETO, fill, [1]);
  });

  it("deletes only demos older than a day, with their data", async () => {
    const demo = (n: number) => `dddddddd-dddd-4ddd-8ddd-dddddddddd0${n}`;
    await db.query(
      `insert into auth.users values
         ($1, '{}', true, now() - interval '25 hours'),
         ($2, '{}', true, now() - interval '23 hours'),
         ($3, '{}', false, now() - interval '1 year')`,
      [demo(1), demo(2), demo(3)],
    );
    const { rows } = await db.query<{ command: string }>("select command from cron.job");
    expect(rows).toHaveLength(1);
    await db.exec(rows[0].command);
    const left = await db.query<{ user_id: string }>(
      "select user_id from calendars where user_id::text like 'dddd%' order by 1",
    );
    expect(left.rows.map((r) => r.user_id)).toEqual([demo(2), demo(3)]);
  });
});
