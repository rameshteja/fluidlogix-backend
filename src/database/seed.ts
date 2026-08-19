import 'dotenv/config';
import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

async function runMigrationAndSeed() {
  const connectionString =
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    'postgresql://neondb_owner:npg_HwvMF2dSlm3J@ep-spring-shadow-awlw30fj-pooler.c-12.us-east-1.aws.neon.tech/neondb?sslmode=require';

  console.log('🔌 Connecting to PostgreSQL Database...');
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('✅ Connected to Neon PostgreSQL!');

    const schemaPath = path.join(__dirname, 'schema.sql');
    const sqlScript = fs.readFileSync(schemaPath, 'utf8');

    console.log('📜 Executing DDL Schema Migration (creating tables)...');
    await client.query(sqlScript);
    console.log('✅ Tables created successfully: users, banks, fleet, billing, load_logs, roles!');

    console.log('🎉 Database Migration Completed Successfully!');
    await client.end();
  } catch (err) {
    console.error('❌ Migration Error:', err.message);
    process.exit(1);
  }
}

runMigrationAndSeed();
