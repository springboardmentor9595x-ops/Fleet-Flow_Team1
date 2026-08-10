import axiosInstance from './axios';

const BASE = '/api/v1/admin';

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export const getVehicles = () => axiosInstance.get(`${BASE}/vehicles`).then(r => r.data);
export const addVehicle  = (data) => axiosInstance.post(`${BASE}/vehicles`, data).then(r => r.data);
export const editVehicle = (id, data) => axiosInstance.put(`${BASE}/vehicles/${id}`, data).then(r => r.data);
export const removeVehicle = (id) => axiosInstance.delete(`${BASE}/vehicles/${id}`);

// ─── Drivers ──────────────────────────────────────────────────────────────────
export const getDrivers  = () => axiosInstance.get(`${BASE}/drivers`).then(r => r.data);
export const assignDriver = (data) => axiosInstance.post(`${BASE}/drivers`, data).then(r => r.data);
export const setDriverStatus = (id, status) => axiosInstance.patch(`${BASE}/drivers/${id}/status`, { status }).then(r => r.data);
export const removeDriver = (id) => axiosInstance.delete(`${BASE}/drivers/${id}`);

// ─── Users ────────────────────────────────────────────────────────────────────
export const getUsers = () => axiosInstance.get(`${BASE}/users`).then(r => r.data);

// ─── Shipment history cleanup ─────────────────────────────────────────────────
export const purgeCompletedShipments = () => axiosInstance.delete(`${BASE}/shipments/history`).then(r => r.data);
export const deleteShipmentAdmin     = (id) => axiosInstance.delete(`${BASE}/shipments/${id}`);
