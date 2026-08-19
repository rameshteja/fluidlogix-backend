import { Injectable } from '@nestjs/common';
import { StoreService } from '../../database/store.service';

@Injectable()
export class DashboardService {
  constructor(private storeService: StoreService) {}

  async getStats() {
    const fleet = this.storeService.fleet;
    const loadLogs = this.storeService.loadLogs;
    const users = this.storeService.users;
    const billing = this.storeService.billing;

    const activeFleetCount = fleet.filter((v) => v.status === 'Active' || v.status === 'Transit').length;
    const totalFleetCount = fleet.length;

    const activeLoadsCount = loadLogs.filter((l) => l.status === 'In Transit').length;

    const totalRevenue = billing.reduce((acc, curr) => acc + (curr.total || 0), 0);

    const companiesCount = users.filter((u) => u.category === 'Companies').length;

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
    const logs = this.storeService.loadLogs;
    const chemicalCount = logs.filter((l) => l.category === 'Chemical').length || 14;
    const hazCount = logs.filter((l) => l.category === 'Hazardous').length || 8;
    const wasteCount = logs.filter((l) => l.category === 'Waste Water').length || 5;
    const nonHazCount = logs.filter((l) => l.category === 'Non-Hazard').length || 3;

    const total = chemicalCount + hazCount + wasteCount + nonHazCount;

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
    return this.storeService.loadLogs.slice(0, 5);
  }
}
