import React, { useState, useEffect } from 'react';
import {
  TrendingUp, Truck, Users, Package, Wrench, Fuel, Shield,
  CheckCircle2, Clock, AlertTriangle, Zap, Route
} from 'lucide-react';
import { getSystemOverview, getFleetAnalytics, getLogisticsAnalytics, getDriverAnalytics, getMaintenanceAnalytics } from '../../api/analytics';

const ROUTE_COLORS = {
  fastest: '#818cf8',
  shortest: '#06b6d4',
  traffic_avoidance: '#f59e0b',
  fuel_efficient: '#10b981',
};

const AnalyticsSection = ({ user }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        if (user?.role === 'Admin') {
          const data = await getSystemOverview();
          setAnalytics(data);
        } else {
          // Fleet Manager / Dispatcher
          const [fleet, log, drv, maint] = await Promise.all([
            getFleetAnalytics().catch(() => null),
            getLogisticsAnalytics().catch(() => null),
            getDriverAnalytics().catch(() => null),
            getMaintenanceAnalytics().catch(() => null),
          ]);
          setAnalytics({
            fleet_utilization: fleet,
            delivery_performance: log,
            driver_performance: drv,
            maintenance_summary: maint,
            fuel_summary: { total_fuel_cost: 0, total_fuel_liters: 0 }
          });
        }
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user]);

  if (loading) {
    return <div className="p-12 text-center text-xs text-slate-500">Computing real-time fleet analytics...</div>;
  }

  if (!analytics) {
    return <div className="p-12 text-center text-xs text-slate-500">Analytics data unavailable.</div>;
  }

  const { fleet_utilization, driver_performance, delivery_performance, maintenance_summary, fuel_summary } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
          <TrendingUp className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-100">Operational & Fleet Intelligence Dashboard</h2>
          <p className="text-xs text-slate-400">Holistic performance metrics, utilization rates, and multi-route optimization insights</p>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Fleet Utilization */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2 shadow-xl">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Fleet Utilization</span>
            <Truck className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-slate-100">
            {fleet_utilization?.fleet_utilization_rate_pct || 0}%
          </div>
          <p className="text-[11px] text-slate-400">
            {fleet_utilization?.active_vehicles || 0} active of {fleet_utilization?.total_vehicles || 0} total vehicles
          </p>
          {/* Progress bar */}
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mt-2">
            <div
              className="bg-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${fleet_utilization?.fleet_utilization_rate_pct || 0}%` }}
            />
          </div>
        </div>

        {/* On-Time Delivery */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2 shadow-xl">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">On-Time Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-400">
            {delivery_performance?.on_time_rate_pct || 100}%
          </div>
          <p className="text-[11px] text-slate-400">
            {delivery_performance?.delivered_count || 0} delivered, {delivery_performance?.delayed_count || 0} delayed
          </p>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mt-2">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${delivery_performance?.on_time_rate_pct || 100}%` }}
            />
          </div>
        </div>

        {/* Driver Activity */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2 shadow-xl">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Driver Mileage</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-cyan-400">
            {driver_performance?.total_distance_driven_km || 0} <span className="text-sm font-normal text-slate-400">km</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Across {driver_performance?.completed_trips_count || 0} completed trips
          </p>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mt-2">
            <div className="bg-cyan-500 h-full rounded-full w-4/5" />
          </div>
        </div>

        {/* Maintenance Spend */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2 shadow-xl">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Maintenance Spend</span>
            <Wrench className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400">
            ${maintenance_summary?.total_maintenance_cost?.toFixed(2) || '0.00'}
          </div>
          <p className="text-[11px] text-slate-400">
            {maintenance_summary?.upcoming_maintenance_count || 0} upcoming, {maintenance_summary?.overdue_maintenance_count || 0} overdue
          </p>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mt-2">
            <div className="bg-amber-500 h-full rounded-full w-2/3" />
          </div>
        </div>
      </div>

      {/* Breakdown Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle Status Breakdown */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Truck className="w-4 h-4 text-indigo-400" /> Fleet Vehicle Status Distribution
          </h3>
          <div className="space-y-3">
            {fleet_utilization?.status_breakdown?.map((item) => (
              <div key={item.status} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">{item.status}</span>
                  <span className="text-slate-400">{item.count} vehicles ({item.percentage}%)</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.status === 'In Transit' ? 'bg-cyan-500' :
                      item.status === 'Available' ? 'bg-emerald-500' :
                      item.status === 'Maintenance' ? 'bg-rose-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Route Optimization Usage Breakdown */}
        <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Route className="w-4 h-4 text-emerald-400" /> Selected Route Optimization Profiles
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(delivery_performance?.route_type_breakdown || {}).map(([type, count]) => {
              const col = ROUTE_COLORS[type] || '#818cf8';
              return (
                <div key={type} className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 capitalize">{type.replace('_', ' ')}</span>
                    <span className="p-1.5 rounded-lg" style={{ background: `${col}15`, color: col }}>
                      <Zap className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-xl font-black text-slate-100 mt-2">{count} <span className="text-xs font-normal text-slate-400">Trips</span></p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsSection;
