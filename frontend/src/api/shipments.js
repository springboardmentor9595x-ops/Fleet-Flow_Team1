import axiosInstance from './axios';

export const getShipments = async () => {
  const response = await axiosInstance.get('/api/v1/shipments');
  return response.data;
};

export const getShipmentDetails = async (shipmentId) => {
  const response = await axiosInstance.get(`/api/v1/shipments/${shipmentId}`);
  return response.data;
};

export const createShipment = async (shipmentData) => {
  const response = await axiosInstance.post('/api/v1/shipments', shipmentData);
  return response.data;
};

export const updateShipment = async (shipmentId, shipmentData) => {
  const response = await axiosInstance.put(`/api/v1/shipments/${shipmentId}`, shipmentData);
  return response.data;
};

export const updateShipmentStatus = async (shipmentId, status, note = '') => {
  const response = await axiosInstance.patch(`/api/v1/shipments/${shipmentId}/status`, { status, note });
  return response.data;
};

export const cancelShipment = async (shipmentId) => {
  const response = await axiosInstance.post(`/api/v1/shipments/${shipmentId}/cancel`);
  return response.data;
};

export const deleteShipment = async (shipmentId) => {
  const response = await axiosInstance.delete(`/api/v1/shipments/${shipmentId}`);
  return response.data;
};

export const getShipmentAlerts = async () => {
  const response = await axiosInstance.get('/api/v1/shipments/alerts');
  return response.data;
};

export const getShipmentHistory = async (customerName = '', vehicleId = '') => {
  const params = {};
  if (customerName) params.customer_name = customerName;
  if (vehicleId) params.vehicle_id = vehicleId;
  const response = await axiosInstance.get('/api/v1/shipments/history', { params });
  return response.data;
};
