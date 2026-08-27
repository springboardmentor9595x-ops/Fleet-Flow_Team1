import api from './axios';

export const getNotifications = async (limit = 50) => {
  const res = await api.get('/api/v1/notifications', { params: { limit } });
  return res.data;
};

export const getUnreadCount = async () => {
  const res = await api.get('/api/v1/notifications/unread-count');
  return res.data;
};

export const markNotificationRead = async (id) => {
  const res = await api.patch(`/api/v1/notifications/${id}/read`);
  return res.data;
};

export const markAllNotificationsRead = async () => {
  const res = await api.post('/api/v1/notifications/mark-all-read');
  return res.data;
};
