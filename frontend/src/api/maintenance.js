import api from './axios';

export const getMaintenanceList = async (params = {}) => {
  const res = await api.get('/api/v1/maintenance', { params });
  return res.data;
};

export const getMaintenanceAlerts = async () => {
  const res = await api.get('/api/v1/maintenance/alerts');
  return res.data;
};

export const scheduleMaintenance = async (data) => {
  const res = await api.post('/api/v1/maintenance', data);
  return res.data;
};

export const updateMaintenance = async (id, data) => {
  const res = await api.put(`/api/v1/maintenance/${id}`, data);
  return res.data;
};

export const deleteMaintenance = async (id) => {
  const res = await api.delete(`/api/v1/maintenance/${id}`);
  return res.data;
};
