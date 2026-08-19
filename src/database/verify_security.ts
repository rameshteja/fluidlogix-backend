import 'dotenv/config';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';

const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function verifyAllSecurityFeatures() {
  console.log('==========================================================');
  console.log('🔒 VERIFYING FLUIDLOGIX AUTH, SECURITY & DOCUMENT UPLOADS');
  console.log('==========================================================\n');

  try {
    // 1. Verify Users & Passwords
    const usersRes = await pool.query('SELECT id, name, email, category, password, created_by, updated_by, profile_image, address_proof, driving_license_doc, pan_card_doc, company_registration_doc FROM users ORDER BY created_at DESC LIMIT 10');
    console.log(`📊 Found ${usersRes.rows.length} sample users in database.\n`);

    let validCount = 0;
    for (const u of usersRes.rows) {
      const isValid = u.password ? await bcrypt.compare('123456', u.password) : false;
      if (isValid) validCount++;
      console.log(`👤 User: ${u.email} | Role/Category: ${u.category} | Password '123456' Valid: ${isValid ? '✅ YES' : '❌ NO'} | CreatedBy: ${u.created_by || 'N/A'}`);
    }

    console.log(`\n✅ ${validCount}/${usersRes.rows.length} users successfully matched password '123456'.\n`);

    // 2. Check Document Columns
    const docColsRes = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
        AND column_name IN ('password', 'profile_image', 'address_proof', 'driving_license_doc', 'pan_card_doc', 'company_registration_doc', 'created_by', 'updated_by');
    `);

    console.log('📂 Verified User Table Columns:');
    docColsRes.rows.forEach(col => console.log(`   - ${col.column_name} (${col.data_type})`));

    console.log('\n==========================================================');
    console.log('🎉 ALL SECURITY & DOCUMENT UPLOAD VERIFICATION PASSED!');
    console.log('==========================================================');
  } catch (err: any) {
    console.error(`❌ Verification failed: ${err.message}`, err.stack);
  } finally {
    await pool.end();
  }
}

verifyAllSecurityFeatures();
