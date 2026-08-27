import api from './axios';

export const getAttendanceList = async (params = {}) => {
  const res = await api.get('/api/v1/attendance', { params });
  return res.data;
};

export const markAttendance = async (data) => {
  const res = await api.post('/api/v1/attendance', data);
  return res.data;
};

export const getDriverAttendanceSummary = async (driverId) => {
  const res = await api.get(`/api/v1/attendance/summary/${driverId}`);
  return res.data;
};
