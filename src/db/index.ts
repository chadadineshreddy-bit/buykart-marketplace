import fs from "fs";
import os from "os";
import path from "path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

function isWritableDir(dirPath: string): boolean {
  try {
    fs.accessSync(dirPath, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveDbUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const dataDir = path.resolve(process.cwd(), "data");
  const bundledDb = path.join(dataDir, "vexora.db");

  if (!fs.existsSync(dataDir) && isWritableDir(path.dirname(dataDir))) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (fs.existsSync(dataDir) && isWritableDir(dataDir)) {
    return `file:${bundledDb.replace(/\\/g, "/")}`;
  }

  // Serverless environments (e.g. Vercel Functions) mount /var/task read-only,
  // so copy the bundled catalog database to writable temp storage once per cold start.
  const tmpDb = path.join(os.tmpdir(), "vexora.db");
  if (!fs.existsSync(tmpDb) && fs.existsSync(bundledDb)) {
    const tmpStaging = `${tmpDb}.${process.pid}.tmp`;
    fs.copyFileSync(bundledDb, tmpStaging);
    if (!fs.existsSync(tmpDb)) {
      fs.renameSync(tmpStaging, tmpDb);
    } else {
      fs.rmSync(tmpStaging, { force: true });
    }
  }
  return `file:${tmpDb.replace(/\\/g, "/")}`;
}

const dbUrl = resolveDbUrl();

const globalForDb = globalThis as unknown as {
  libsqlClient?: ReturnType<typeof createClient>;
};

export const client =
  globalForDb.libsqlClient ??
  createClient({
    url: dbUrl,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.libsqlClient = client;
}

export const db = drizzle(client, { schema });

let initializedPragmas = false;
export async function ensureDbPragmas() {
  if (initializedPragmas) return;
  initializedPragmas = true;
  if (dbUrl.startsWith("file:")) {
    await client.execute("PRAGMA journal_mode = WAL;");
    await client.execute("PRAGMA synchronous = NORMAL;");
    await client.execute("PRAGMA foreign_keys = ON;");
  }
}
