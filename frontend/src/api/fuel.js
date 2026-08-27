import api from './axios';

export const getFuelRecords = async (params = {}) => {
  const res = await api.get('/api/v1/fuel', { params });
  return res.data;
};

export const logFuelRefill = async (data) => {
  const res = await api.post('/api/v1/fuel', data);
  return res.data;
};

export const getFuelEfficiencyAnalytics = async () => {
  const res = await api.get('/api/v1/fuel/analytics/efficiency');
  return res.data;
};

export const deleteFuelRecord = async (id) => {
  const res = await api.delete(`/api/v1/fuel/${id}`);
  return res.data;
};
