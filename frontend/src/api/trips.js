import axiosInstance from './axios';

export const getTrips = async () => {
  const response = await axiosInstance.get('/api/v1/trips');
  return response.data;
};

export const getTripDetails = async (tripId) => {
  const response = await axiosInstance.get(`/api/v1/trips/${tripId}`);
  return response.data;
};

export const getRouteOptions = async (startLat, startLng, destLat, destLng) => {
  const response = await axiosInstance.get('/api/v1/trips/route-options', {
    params: { start_lat: startLat, start_lng: startLng, dest_lat: destLat, dest_lng: destLng }
  });
  return response.data;
};

export const createTrip = async (tripData) => {
  const response = await axiosInstance.post('/api/v1/trips', tripData);
  return response.data;
};

export const startTrip = async (tripId) => {
  const response = await axiosInstance.post(`/api/v1/trips/${tripId}/start`);
  return response.data;
};

export const endTrip = async (tripId) => {
  const response = await axiosInstance.post(`/api/v1/trips/${tripId}/end`);
  return response.data;
};

export const recalculateRoute = async (tripId, routeType = 'fastest') => {
  const response = await axiosInstance.post(`/api/v1/trips/${tripId}/recalculate-route`, null, {
    params: { route_type: routeType }
  });
  return response.data;
};

export const deleteTrip = async (tripId) => {
  const response = await axiosInstance.delete(`/api/v1/trips/${tripId}`);
  return response.data;
};
