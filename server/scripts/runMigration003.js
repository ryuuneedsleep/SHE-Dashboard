/**
 * SPLD SAFETY - Run Migration 003: Dynamic Dropdown Options & Enhancements
 * Supports TEST_DATABASE_URL (recommended for dev/testing) and refuses running
 * against Production DATABASE_URL unless explicitly passed --allow-production.
 */

import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { neon } from '@neondatabase/serverless';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const allowProd = process.argv.includes('--allow-production');
  const testDbUrl = process.env.TEST_DATABASE_URL?.trim();
  const prodDbUrl = process.env.DATABASE_URL?.trim();

  const targetUrl = testDbUrl || (allowProd ? prodDbUrl : null);

  if (!targetUrl) {
    console.error('Migration 003 aborted: TEST_DATABASE_URL is not configured.');
    console.error('To protect Production DB, set TEST_DATABASE_URL or pass --allow-production deliberately.');
    process.exit(1);
  }

  const sql = neon(targetUrl);
  const migrationPath = path.join(
    __dirname,
    '../database/migrations/003_dynamic_options_and_enhancements.sql'
  );
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');

  console.log('=== RUNNING MIGRATION 003_dynamic_options_and_enhancements.sql ===\n');
  console.log(`Target: ${testDbUrl ? 'TEST_DATABASE_URL (Isolated Test DB)' : 'DATABASE_URL (Explicit --allow-production)'}\n`);

  // Strip BEGIN; / COMMIT; wrapper and split statements carefully for HTTP execution
  const cleanedSql = migrationSql
    .replace(/^BEGIN;\s*/im, '')
    .replace(/\s*COMMIT;\s*$/im, '');

  // Execute DO blocks and DDL/DML statements in order
  const statements = [];
  let remaining = cleanedSql.trim();

  while (remaining.length > 0) {
    remaining = remaining.replace(/^(--.*|\s)+/g, '');
    if (!remaining) break;

    if (remaining.startsWith('DO $$')) {
      const endIdx = remaining.indexOf('END $$;');
      if (endIdx === -1) throw new Error('Unterminated DO $$ block');
      statements.push(remaining.slice(0, endIdx + 'END $$;'.length));
      remaining = remaining.slice(endIdx + 'END $$;'.length).trim();
    } else {
      const semiIdx = remaining.indexOf(';');
      if (semiIdx === -1) {
        statements.push(remaining);
        break;
      }
      statements.push(remaining.slice(0, semiIdx + 1));
      remaining = remaining.slice(semiIdx + 1).trim();
    }
  }

  for (let i = 0; i < statements.length; i++) {
    console.log(`Executing Statement ${i + 1}/${statements.length}...`);
    await sql.query(statements[i]);
  }

  console.log('\n✅ Migration 003 executed successfully!');
}

run().catch((err) => {
  console.error('Migration 003 failed:', err.message);
  process.exit(1);
});
