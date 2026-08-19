import { Injectable } from '@nestjs/common';
import { StoreService } from '../../database/store.service';

@Injectable()
export class DashboardService {
  constructor(private storeService: StoreService) {}

  async getStats() {
    const fleetRes = await this.storeService.query('SELECT status FROM fleet');
    const totalFleetCount = fleetRes.rows.length;
    const activeFleetCount = fleetRes.rows.filter(
      (v: any) => v.status === 'Active' || v.status === 'Transit',
    ).length;

    const logsRes = await this.storeService.query(
      "SELECT COUNT(*) FROM load_logs WHERE status = 'In Transit'",
    );
    const activeLoadsCount = parseInt(logsRes.rows[0].count, 10);

    const billingRes = await this.storeService.query('SELECT total FROM billing');
    const totalRevenue = billingRes.rows.reduce(
      (acc: number, curr: any) => acc + parseFloat(curr.total || 0),
      0,
    );

    const usersRes = await this.storeService.query(
      "SELECT COUNT(*) FROM users WHERE category = 'Companies'",
    );
    const companiesCount = parseInt(usersRes.rows[0].count, 10);

    return [
      {
        id: 'stat-1',
        title: 'Active Fleet',
        value: `${activeFleetCount} / ${totalFleetCount}`,
        change: '+12.5%',
        isPositive: true,
        description: 'Tankers currently active & in-transit',
        iconType: 'truck',
      },
      {
        id: 'stat-2',
        title: 'Active Loads',
        value: activeLoadsCount.toString(),
        change: '+8.3%',
        isPositive: true,
        description: 'Decanting & dispatch in progress',
        iconType: 'activity',
      },
      {
        id: 'stat-3',
        title: 'Total Freight Revenue',
        value: `₹${(totalRevenue / 1000).toFixed(1)}K`,
        change: '+15.2%',
        isPositive: true,
        description: 'Monthly freight settlements',
        iconType: 'wallet',
      },
      {
        id: 'stat-4',
        title: 'Partner Companies',
        value: companiesCount.toString(),
        change: '+4',
        isPositive: true,
        description: 'Onboarded chemical manufacturers',
        iconType: 'building',
      },
    ];
  }

  async getRevenueTrend() {
    return [
      { month: 'Jan', revenue: 420, trips: 180, revenueDisplay: '₹4,20,000', tripsDisplay: '180 Trips' },
      { month: 'Feb', revenue: 480, trips: 210, revenueDisplay: '₹4,80,000', tripsDisplay: '210 Trips' },
      { month: 'Mar', revenue: 530, trips: 240, revenueDisplay: '₹5,30,000', tripsDisplay: '240 Trips' },
      { month: 'Apr', revenue: 510, trips: 225, revenueDisplay: '₹5,10,000', tripsDisplay: '225 Trips' },
      { month: 'May', revenue: 620, trips: 280, revenueDisplay: '₹6,20,000', tripsDisplay: '280 Trips' },
      { month: 'Jun', revenue: 690, trips: 310, revenueDisplay: '₹6,90,000', tripsDisplay: '310 Trips' },
      { month: 'Jul', revenue: 740, trips: 345, revenueDisplay: '₹7,40,000', tripsDisplay: '345 Trips' },
    ];
  }

  async getMaterialDistribution() {
    const res = await this.storeService.query(
      'SELECT category, COUNT(*) as count FROM load_logs GROUP BY category',
    );
    const rows = res.rows;

    const chemicalCount = parseInt(rows.find((r: any) => r.category === 'Chemical')?.count || '14', 10);
    const hazCount = parseInt(rows.find((r: any) => r.category === 'Hazardous')?.count || '8', 10);
    const wasteCount = parseInt(rows.find((r: any) => r.category === 'Waste Water')?.count || '5', 10);
    const nonHazCount = parseInt(rows.find((r: any) => r.category === 'Non-Hazard')?.count || '3', 10);

    const total = chemicalCount + hazCount + wasteCount + nonHazCount || 1;

    return [
      {
        name: 'Chemical',
        count: chemicalCount,
        percentage: Math.round((chemicalCount / total) * 100),
        color: '#3B82F6',
        loadsDisplay: `${chemicalCount} Dispatches`,
      },
      {
        name: 'Hazardous',
        count: hazCount,
        percentage: Math.round((hazCount / total) * 100),
        color: '#EF4444',
        loadsDisplay: `${hazCount} Dispatches`,
      },
      {
        name: 'Waste Water',
        count: wasteCount,
        percentage: Math.round((wasteCount / total) * 100),
        color: '#F59E0B',
        loadsDisplay: `${wasteCount} Dispatches`,
      },
      {
        name: 'Non-Hazard',
        count: nonHazCount,
        percentage: Math.round((nonHazCount / total) * 100),
        color: '#10B981',
        loadsDisplay: `${nonHazCount} Dispatches`,
      },
    ];
  }

  async getRecentLoadLogs() {
    const res = await this.storeService.query(
      'SELECT * FROM load_logs ORDER BY created_at DESC LIMIT 5',
    );
    return res.rows.map((r: any) => ({
      id: r.id,
      date: r.date,
      vehicle: r.vehicle,
      driver: r.driver,
      driverPhone: r.driver_phone,
      company: r.company,
      material: r.material,
      category: r.category,
      weightKg: parseFloat(r.weight_kg || 0),
      weightDisplay: r.weight_display,
      from: r.from_location,
      to: r.to_location,
      route: r.route,
      type: r.type,
      loadTime: r.load_time,
      unloadTime: r.unload_time,
      status: r.status,
      amount: parseFloat(r.amount || 0),
      sealNo: r.seal_no,
      hazardClass: r.hazard_class,
      createdAt: r.created_at,
    }));
  }
}
