import api from './axios';

export const getFleetAnalytics = async () => {
  const res = await api.get('/api/v1/analytics/fleet');
  return res.data;
};

export const getDriverAnalytics = async () => {
  const res = await api.get('/api/v1/analytics/drivers');
  return res.data;
};

export const getLogisticsAnalytics = async () => {
  const res = await api.get('/api/v1/analytics/logistics');
  return res.data;
};

export const getMaintenanceAnalytics = async () => {
  const res = await api.get('/api/v1/analytics/maintenance');
  return res.data;
};

export const getSystemOverview = async () => {
  const res = await api.get('/api/v1/analytics/overview');
  return res.data;
};
