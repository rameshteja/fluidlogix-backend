import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class StoreService implements OnModuleInit {
  private logger = new Logger(StoreService.name);
  private pool: Pool;

  public users: any[] = [];
  public banks: any[] = [];
  public fleet: any[] = [];
  public billing: any[] = [];
  public loadLogs: any[] = [];
  public roles: any[] = [];

  constructor() {
    const connectionString =
      process.env.POSTGRES_URL ||
      process.env.DATABASE_URL ||
      'postgresql://neondb_owner:npg_HwvMF2dSlm3J@ep-spring-shadow-awlw30fj-pooler.c-12.us-east-1.aws.neon.tech/neondb?sslmode=require';

    this.pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });
  }

  async onModuleInit() {
    this.seedInMemoryData();
    await this.syncDatabaseSeed();
  }

  async query(sql: string, params: any[] = []): Promise<any> {
    try {
      return await this.pool.query(sql, params);
    } catch (error: any) {
      this.logger.error(`Database Query Error: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async syncDatabaseSeed() {
    try {
      this.logger.log('Synchronizing baseline database tables and schema migrations...');

      // Schema Alterations (Ensure columns exist)
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS password VARCHAR(255);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS created_by VARCHAR(64);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_by VARCHAR(64);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_image VARCHAR(512);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS address_proof VARCHAR(512);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS driving_license_doc VARCHAR(512);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS pan_card_doc VARCHAR(512);');
      await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS company_registration_doc VARCHAR(512);');

      // 1. Roles
      const rolesRes = await this.pool.query('SELECT COUNT(*) FROM roles');
      if (parseInt(rolesRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding roles into PostgreSQL...');
        for (const r of this.roles) {
          await this.pool.query(
            `INSERT INTO roles (id, name, code, description, badge_color, user_count, is_system_locked, security_level, permissions)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
            [
              r.id,
              r.name,
              r.code,
              r.description,
              r.badgeColor,
              r.userCount || 0,
              r.isSystemLocked || false,
              r.securityLevel || 'Standard',
              JSON.stringify(r.permissions || {}),
            ],
          );
        }
      }

      // 2. Users
      const usersRes = await this.pool.query('SELECT COUNT(*) FROM users');
      if (parseInt(usersRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding users into PostgreSQL...');
        for (const u of this.users) {
          await this.pool.query(
            `INSERT INTO users (
              id, name, email, phone, category, license_no, license_expiry_date,
              assigned_vehicle, company, owner, verified, status, vehicles_count,
              drivers_count, date_registered
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            ON CONFLICT (id) DO NOTHING`,
            [
              u.id,
              u.name,
              u.email,
              u.phone,
              u.category,
              u.licenseNo || null,
              u.licenseExpiryDate || null,
              u.assignedVehicle || null,
              u.company || null,
              u.owner || null,
              u.verified || 'Verified',
              u.status || 'Active',
              u.vehiclesCount || 0,
              u.driversCount || 0,
              u.dateRegistered || new Date().toISOString().split('T')[0],
            ],
          );
        }
      }

      // 3. Banks
      const banksRes = await this.pool.query('SELECT COUNT(*) FROM banks');
      if (parseInt(banksRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding banks into PostgreSQL...');
        for (const b of this.banks) {
          await this.pool.query(
            `INSERT INTO banks (
              id, owner_name, owner_phone, pan_number, assigned_tankers, bank_name,
              account_holder, account_number, masked_account_number, account_type,
              ifsc_code, branch_name, city, state, upi_id, verification_status,
              payout_status, is_primary_payout_account, monthly_settlement_amt,
              monthly_settlement_display, total_settled_ytd, total_settled_ytd_display,
              tds_declaration_submitted, created_date
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
            ON CONFLICT (id) DO NOTHING`,
            [
              b.id,
              b.ownerName,
              b.ownerPhone,
              b.panNumber,
              b.assignedTankers || [],
              b.bankName,
              b.accountHolder,
              b.accountNumber,
              b.maskedAccountNumber,
              b.accountType,
              b.ifscCode,
              b.branchName,
              b.city,
              b.state,
              b.upiId || null,
              b.verificationStatus || 'Verified',
              b.payoutStatus || 'Ready for Payout',
              b.isPrimaryPayoutAccount || false,
              b.monthlySettlementAmt || 0,
              b.monthlySettlementDisplay || '₹0',
              b.totalSettledYTD || 0,
              b.totalSettledYTDDisplay || '₹0',
              b.tdsDeclarationSubmitted !== undefined ? b.tdsDeclarationSubmitted : true,
              b.createdDate || null,
            ],
          );
        }
      }

      // 4. Fleet
      const fleetRes = await this.pool.query('SELECT COUNT(*) FROM fleet');
      if (parseInt(fleetRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding fleet into PostgreSQL...');
        for (const f of this.fleet) {
          await this.pool.query(
            `INSERT INTO fleet (
              id, plate_no, tanker_type, capacity, capacity_display, owner, driver,
              company, material, status, last_service_date, current_location,
              registration_date, gps_status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            ON CONFLICT (id) DO NOTHING`,
            [
              f.id,
              f.plateNo,
              f.tankerType,
              f.capacity,
              f.capacityDisplay,
              f.owner,
              f.driver,
              f.company,
              f.material,
              f.status || 'Active',
              f.lastServiceDate || null,
              f.currentLocation || null,
              f.registrationDate || new Date().toISOString().split('T')[0],
              f.gpsStatus || 'Online',
            ],
          );
        }
      }

      // 5. Billing
      const billingRes = await this.pool.query('SELECT COUNT(*) FROM billing');
      if (parseInt(billingRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding billing into PostgreSQL...');
        for (const bl of this.billing) {
          await this.pool.query(
            `INSERT INTO billing (
              id, invoice_no, vehicle, plate_no, owner, month, trips,
              total_weight_kg, total_weight_display, local_trips, non_local_trips,
              local_amt, local_amt_display, non_local_amt, non_local_amt_display,
              total, total_display, status, generated_date, due_date, paid_date,
              payment_method, transaction_ref
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
            ON CONFLICT (id) DO NOTHING`,
            [
              bl.id,
              bl.invoiceNo,
              bl.vehicle,
              bl.plateNo,
              bl.owner,
              bl.month,
              bl.trips || 0,
              bl.totalWeightKg || 0,
              bl.totalWeightDisplay || '0 kg',
              bl.localTrips || 0,
              bl.nonLocalTrips || 0,
              bl.localAmt || 0,
              bl.localAmtDisplay || '₹0',
              bl.nonLocalAmt || 0,
              bl.nonLocalAmtDisplay || '₹0',
              bl.total || 0,
              bl.totalDisplay || '₹0',
              bl.status || 'Generated',
              bl.generatedDate || null,
              bl.dueDate || null,
              bl.paidDate || null,
              bl.paymentMethod || null,
              bl.transactionRef || null,
            ],
          );
        }
      }

      // 6. Load Logs
      const logsRes = await this.pool.query('SELECT COUNT(*) FROM load_logs');
      if (parseInt(logsRes.rows[0].count, 10) === 0) {
        this.logger.log('Seeding load_logs into PostgreSQL...');
        for (const l of this.loadLogs) {
          await this.pool.query(
            `INSERT INTO load_logs (
              id, date, vehicle, driver, driver_phone, company, material, category,
              weight_kg, weight_display, from_location, to_location, route, type,
              load_time, unload_time, status, amount, seal_no, hazard_class
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
            ON CONFLICT (id) DO NOTHING`,
            [
              l.id,
              l.date,
              l.vehicle,
              l.driver,
              l.driverPhone || null,
              l.company,
              l.material,
              l.category,
              l.weightKg,
              l.weightDisplay,
              l.from,
              l.to,
              l.route,
              l.type,
              l.loadTime || null,
              l.unloadTime || null,
              l.status || 'In Transit',
              l.amount || 0,
              l.sealNo || null,
              l.hazardClass || null,
            ],
          );
        }
      }

      this.logger.log('✅ Baseline seed synchronization complete!');
    } catch (err: any) {
      this.logger.warn(`Database seed sync notice: ${err.message}`);
    }
  }

  private seedInMemoryData() {
    this.users = [
      {
        id: 'USR-D101',
        name: 'Suresh Mohan',
        phone: '+91 98765 43210',
        email: 'suresh.mohan@fluidlogix.com',
        category: 'Drivers',
        licenseNo: 'DL-AP-1234567',
        licenseExpiryDate: '2028-10-15',
        assignedVehicle: 'TK-001',
        company: 'ChemCorp Ltd',
        owner: 'Ravi Kumar',
        vehiclesCount: 1,
        driversCount: 1,
        bankAccount: 'SBI ****4532',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2025-07-18',
        role: 'DRIVER',
      },
      {
        id: 'USR-D102',
        name: 'Ramesh Kumar',
        phone: '+91 87654 32109',
        email: 'ramesh.kumar@fluidlogix.com',
        category: 'Drivers',
        licenseNo: 'DL-TS-2345678',
        licenseExpiryDate: '2027-04-20',
        assignedVehicle: 'TK-002',
        company: 'HazWaste Solutions',
        owner: 'Prakash Reddy',
        vehiclesCount: 1,
        driversCount: 1,
        bankAccount: 'HDFC ****2341',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2025-07-15',
        role: 'DRIVER',
      },
      {
        id: 'USR-O201',
        name: 'Ravi Kumar',
        phone: '+91 98765 43210',
        email: 'ravi.kumar@logisticsnet.in',
        category: 'Owners',
        company: 'Ravi Transports & Logistics',
        fleetSize: 6,
        activeFleetCount: 5,
        vehiclesCount: 6,
        driversCount: 6,
        bankAccount: 'SBI ****4532',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2025-07-18',
        role: 'FLEET_OWNER',
      },
      {
        id: 'USR-O202',
        name: 'Prakash Reddy',
        phone: '+91 87654 32109',
        email: 'prakash.reddy@transfreight.in',
        category: 'Owners',
        company: 'Reddy Logistics',
        fleetSize: 4,
        activeFleetCount: 4,
        vehiclesCount: 4,
        driversCount: 4,
        bankAccount: 'HDFC ****2341',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2025-07-15',
        role: 'FLEET_OWNER',
      },
      {
        id: 'USR-C301',
        name: 'ChemCorp Ltd',
        phone: '+91 040 23456789',
        email: 'contact@chemcorp.com',
        category: 'Companies',
        contactPerson: 'Dr. K. S. Rao',
        activeFleetCount: 24,
        vehiclesCount: 24,
        driversCount: 20,
        bankAccount: 'SBI ****1122',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2025-07-18',
        role: 'COMPANY_ADMIN',
      },
      {
        id: 'usr-admin',
        name: 'Ramesh Teja (Admin)',
        phone: '+91 99999 88888',
        email: 'admin@fluidlogix.com',
        category: 'Companies',
        company: 'FluidLogix Admin HQ',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: '2024-01-01',
        role: 'SUPER_ADMIN',
      },
    ];

    this.banks = [
      {
        id: 'OBNK-001',
        ownerName: 'Ravi Kumar',
        ownerPhone: '+91 98451 22310',
        panNumber: 'ABCDE1234F',
        assignedTankers: ['TK-001', 'TK-008'],
        bankName: 'HDFC Bank',
        accountHolder: 'Ravi Kumar Transport & Logistics',
        accountNumber: '50200084920194',
        maskedAccountNumber: '•••• •••• 0194',
        accountType: 'Transporter Escrow',
        ifscCode: 'HDFC0001234',
        branchName: 'Visakhapatnam Port Branch',
        city: 'Visakhapatnam',
        state: 'Andhra Pradesh',
        verificationStatus: 'Verified',
        payoutStatus: 'Ready for Payout',
        isPrimaryPayoutAccount: true,
        upiId: 'ravikumar.fleet@okhdfcbank',
        monthlySettlementAmt: 277400,
        monthlySettlementDisplay: '₹2,77,400',
        totalSettledYTD: 1845000,
        totalSettledYTDDisplay: '₹18,45,000',
        createdDate: '12 Jan 2024',
      },
      {
        id: 'OBNK-002',
        ownerName: 'Prakash Reddy',
        ownerPhone: '+91 97312 88410',
        panNumber: 'PQRSW5678K',
        assignedTankers: ['TK-002', 'TK-009'],
        bankName: 'State Bank of India',
        accountHolder: 'Reddy Transports Partnership Firm',
        accountNumber: '38194019284',
        maskedAccountNumber: '•••• •••• 9284',
        accountType: 'Current Account',
        ifscCode: 'SBIN0004812',
        branchName: 'MIDC Industrial Estate Branch',
        city: 'Hyderabad',
        state: 'Telangana',
        verificationStatus: 'Verified',
        payoutStatus: 'Ready for Payout',
        isPrimaryPayoutAccount: true,
        upiId: 'prakash.reddy@oksbi',
        monthlySettlementAmt: 312000,
        monthlySettlementDisplay: '₹3,12,000',
        totalSettledYTD: 2150000,
        totalSettledYTDDisplay: '₹21,50,000',
        createdDate: '05 Mar 2024',
      },
    ];

    this.fleet = [
      {
        id: 'TK-001',
        plateNo: 'AP09AB1234',
        tankerType: 'Chemical Tanker',
        capacity: 20000,
        capacityDisplay: '20,000 L',
        owner: 'Ravi Kumar',
        driver: 'Suresh Mohan',
        company: 'ChemCorp Ltd',
        material: 'Chemical',
        status: 'Active',
        lastServiceDate: '2025-06-15',
        registrationDate: '2023-01-10',
        gpsStatus: 'Online',
        currentLocation: 'Visakhapatnam Port Depot',
      },
      {
        id: 'TK-002',
        plateNo: 'TS07CD5678',
        tankerType: 'Hazmat Tanker',
        capacity: 25000,
        capacityDisplay: '25,000 L',
        owner: 'Prakash Reddy',
        driver: 'Ramesh Kumar',
        company: 'HazWaste Solutions',
        material: 'Hazardous',
        status: 'Transit',
        lastServiceDate: '2025-07-01',
        registrationDate: '2023-03-22',
        gpsStatus: 'Online',
        currentLocation: 'NH-65 Vijayawada Highway',
      },
    ];

    this.billing = [
      {
        id: 'BILL-2025-07-001',
        vehicle: 'TK-001',
        plateNo: 'AP09AB1234',
        owner: 'Ravi Kumar',
        month: 'July 2025',
        trips: 28,
        totalWeightKg: 498000,
        totalWeightDisplay: '498,000 kg',
        localTrips: 8,
        nonLocalTrips: 20,
        localAmt: 18400,
        localAmtDisplay: '₹18,400',
        nonLocalAmt: 116400,
        nonLocalAmtDisplay: '₹1,16,400',
        total: 134800,
        totalDisplay: '₹1,34,800',
        status: 'Paid',
        invoiceNo: 'INV-2025-07-001',
        generatedDate: '01 Jul 2025',
        dueDate: '10 Aug 2025',
        paidDate: '20 Jul 2025',
        paymentMethod: 'NEFT Transfer',
        transactionRef: 'TXN891238910',
      },
      {
        id: 'BILL-2025-07-002',
        vehicle: 'TK-002',
        plateNo: 'TS07CD5678',
        owner: 'Prakash Reddy',
        month: 'July 2025',
        trips: 32,
        totalWeightKg: 580000,
        totalWeightDisplay: '580,000 kg',
        localTrips: 10,
        nonLocalTrips: 22,
        localAmt: 22000,
        localAmtDisplay: '₹22,000',
        nonLocalAmt: 145000,
        nonLocalAmtDisplay: '₹1,45,000',
        total: 167000,
        totalDisplay: '₹1,67,000',
        status: 'Pending',
        invoiceNo: 'INV-2025-07-002',
        generatedDate: '01 Jul 2025',
        dueDate: '15 Aug 2025',
      },
    ];

    this.loadLogs = [
      {
        id: 'LOG-8841',
        date: '19 Jul 2025',
        vehicle: 'TK-001',
        driver: 'Suresh Mohan',
        driverPhone: '+91 98451 22310',
        company: 'ChemCorp Ltd',
        material: 'Sulphuric Acid',
        category: 'Chemical',
        weightKg: 18500,
        weightDisplay: '18,500 kg',
        from: 'Visakhapatnam Port',
        to: 'Hyderabad MIDC',
        route: 'Visakhapatnam Port → Hyderabad MIDC',
        type: 'Non-Local',
        loadTime: '06:30',
        unloadTime: '18:45',
        status: 'Completed',
        amount: 45000,
        sealNo: 'SL-8842',
        hazardClass: 'Class 8 - Corrosive',
      },
      {
        id: 'LOG-8842',
        date: '19 Jul 2025',
        vehicle: 'TK-002',
        driver: 'Ramesh Kumar',
        driverPhone: '+91 97312 88410',
        company: 'HazWaste Solutions',
        material: 'Industrial Effluent',
        category: 'Hazardous',
        weightKg: 22000,
        weightDisplay: '22,000 kg',
        from: 'Kakinada Refinery',
        to: 'Vijayawada Treatment Plant',
        route: 'Kakinada Refinery → Vijayawada Treatment Plant',
        type: 'Non-Local',
        loadTime: '08:15',
        unloadTime: '—',
        status: 'In Transit',
        amount: 52000,
        sealNo: 'SL-9910',
        hazardClass: 'Class 9 - Toxic/Hazardous',
      },
    ];

    this.roles = [
      {
        id: 'ROLE-01',
        name: 'Super Admin',
        code: 'SUPER_ADMIN',
        description: 'Full root access to system settings, billing, users & compliance.',
        badgeColor: 'bg-purple-500/15 text-purple-500 border-purple-500/30',
        userCount: 3,
        isSystemLocked: true,
        securityLevel: 'Master',
        permissions: {
          'mod-users': ['view', 'add', 'edit', 'delete', 'export', 'approve', 'audit'],
          'mod-banks': ['view', 'add', 'edit', 'delete', 'export', 'approve', 'audit'],
          'mod-fleet': ['view', 'add', 'edit', 'delete', 'export', 'approve'],
          'mod-billing': ['view', 'add', 'edit', 'delete', 'export', 'approve', 'print', 'audit'],
          'mod-loadlogs': ['view', 'add', 'edit', 'delete', 'export', 'print'],
        },
      },
      {
        id: 'ROLE-02',
        name: 'Fleet Manager',
        code: 'FLEET_MANAGER',
        description: 'Manages vehicles, driver assignments, and trip dispatches.',
        badgeColor: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
        userCount: 8,
        isSystemLocked: false,
        securityLevel: 'Elevated',
        permissions: {
          'mod-users': ['view', 'add', 'edit'],
          'mod-fleet': ['view', 'add', 'edit', 'export'],
          'mod-loadlogs': ['view', 'add', 'edit', 'print'],
        },
      },
    ];
  }
}
