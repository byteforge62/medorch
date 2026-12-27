/**
 * Minimal in-memory stand-in for Prisma used by the seed tests. It implements
 * only the calls prisma/demo-seed.ts makes, so seed idempotency can run without
 * a PostgreSQL server. Transactions snapshot the store and restore it on throw.
 */
export type Row = Record<string, unknown>;

export type FakeDatabase = Record<string, Row[]>;

const OPERATORS = new Set(["in", "notIn", "not", "lt", "lte", "gt", "gte", "equals", "path"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

function isOperatorObject(value: unknown) {
  return isPlainObject(value) && Object.keys(value).some((key) => OPERATORS.has(key));
}

// Composite uniques arrive as { scheduleId_userId_role: { ... } }
function normalizeWhere(where: Row = {}): Row {
  const keys = Object.keys(where);
  const only = keys.length === 1 ? keys[0] : undefined;
  const value = only ? where[only] : undefined;

  return only && isPlainObject(value) && !isOperatorObject(value)
    ? value
    : where;
}

function numeric(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  return Number.NaN;
}

function same(left: unknown, right: unknown) {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return left === right;
}

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(normalizeWhere(where)).every(([key, condition]) => {
    if (key === "OR") {
      return (condition as Row[]).some((clause) => matches(row, clause));
    }

    if (key === "AND") {
      return (condition as Row[]).every((clause) => matches(row, clause));
    }

    const value = row[key];

    if (isPlainObject(condition)) {
      if ("path" in condition) {
        const path = condition.path;
        if (!Array.isArray(path)) return false;

        let current: unknown = value;
        for (const segment of path) {
          if (!isPlainObject(current)) return false;
          current = current[String(segment)];
        }

        return "equals" in condition ? same(current, condition.equals) : false;
      }

      if ("in" in condition) {
        return (condition.in as unknown[]).some((item) => same(value, item));
      }

      if ("notIn" in condition) {
        return !(condition.notIn as unknown[]).some((item) => same(value, item));
      }

      if ("not" in condition) return !same(value, condition.not);
      if ("lt" in condition) return numeric(value) < numeric(condition.lt);
      if ("lte" in condition) return numeric(value) <= numeric(condition.lte);
      if ("gt" in condition) return numeric(value) > numeric(condition.gt);
      if ("gte" in condition) return numeric(value) >= numeric(condition.gte);

      return same(value, condition);
    }

    return same(value, condition);
  });
}

function sortRows(rows: Row[], orderBy?: Record<string, "asc" | "desc">) {
  const [field, direction] = Object.entries(orderBy ?? {})[0] ?? [];
  if (!field) return rows;

  rows.sort((left, right) => {
    const first = numeric(left[field]);
    const second = numeric(right[field]);

    const result =
      Number.isNaN(first) || Number.isNaN(second)
        ? String(left[field]).localeCompare(String(right[field]))
        : first - second;

    return direction === "desc" ? -result : result;
  });

  return rows;
}

export type Args = {
  where?: Row;
  data?: Row;
  create?: Row;
  update?: Row;
  orderBy?: Record<string, "asc" | "desc">;
  select?: Row;
};

function makeModel(db: FakeDatabase, name: string) {
  const rows = () => (db[name] ??= []);

  return {
    async findUnique({ where }: Args) {
      return rows().find((row) => matches(row, where)) ?? null;
    },
    async findFirst({ where, orderBy }: Args) {
      const found = sortRows(
        rows().filter((row) => matches(row, where)),
        orderBy,
      );
      return found[0] ?? null;
    },
    async findMany({ where, orderBy }: Args = {}) {
      return sortRows(
        rows().filter((row) => matches(row, where)),
        orderBy,
      ).map((row) => ({ ...row }));
    },
    async create({ data }: Args) {
      const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      rows().push(row);
      return { ...row };
    },
    async update({ where, data }: Args) {
      const row = rows().find((candidate) => matches(candidate, where));

      if (!row) throw new Error(`${name}.update: record not found`);

      Object.assign(row, data);
      return { ...row };
    },
    async updateMany({ where, data }: Args) {
      let count = 0;

      for (const row of rows()) {
        if (!matches(row, where)) continue;

        Object.assign(row, data);
        count += 1;
      }

      return { count };
    },
    async deleteMany({ where }: Args) {
      const kept = rows().filter((row) => !matches(row, where));
      const removed = rows().length - kept.length;
      db[name] = kept;

      return { count: removed };
    },
    async upsert({ where, create, update }: Args) {
      const row = rows().find((candidate) => matches(candidate, where));

      if (row) {
        Object.assign(row, update ?? {});
        return { ...row };
      }

      const created = { id: crypto.randomUUID(), createdAt: new Date(), ...create };
      rows().push(created);

      return { ...created };
    },
  };
}

export type FakeModel = {
  findUnique(args?: Args): Promise<Row | null>;
  findFirst(args?: Args): Promise<Row | null>;
  findMany(args?: Args): Promise<Row[]>;
  create(args: Args): Promise<Row>;
  update(args: Args): Promise<Row>;
  updateMany(args?: Args): Promise<{ count: number }>;
  deleteMany(args?: Args): Promise<{ count: number }>;
  upsert(args: Args): Promise<Row>;
};

export type FakePrisma = {
  $transaction<T>(run: (tx: FakePrisma) => Promise<T>, options?: unknown): Promise<T>;
  $disconnect(): Promise<void>;
} & Record<string, FakeModel>;

export function createFakeDatabase(initial: FakeDatabase = {}) {
  const db: FakeDatabase = structuredClone(initial);
  const models = new Map<string, ReturnType<typeof makeModel>>();

  const client = new Proxy({} as FakePrisma, {
    get(_target, property: string) {
      if (property === "$transaction") {
        return async <T>(run: (tx: FakePrisma) => Promise<T>) => {
          const snapshot = structuredClone(db);

          try {
            return await run(client);
          } catch (error) {
            for (const key of Object.keys(db)) delete db[key];
            Object.assign(db, snapshot);
            throw error;
          }
        };
      }

      if (property === "$disconnect") return async () => {};
      if (property === "then") return undefined;

      const existing = models.get(property);

      if (existing) return existing;

      const model = makeModel(db, property);
      models.set(property, model);


      return model;
    },
  });

  return { db, prisma: client };
}
