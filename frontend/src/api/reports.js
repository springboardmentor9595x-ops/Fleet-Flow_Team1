import api from './axios';

export const previewReport = async (params) => {
  const res = await api.get('/api/v1/reports/preview', { params });
  return res.data;
};

export const getExportCsvUrl = (reportType, startDate, endDate) => {
  const base = api.defaults.baseURL || 'http://127.0.0.1:8000';
  const s = startDate ? `&start_date=${startDate}` : '';
  const e = endDate ? `&end_date=${endDate}` : '';
  return `${base}/api/v1/reports/export/csv?report_type=${reportType}${s}${e}`;
};

export const getExportPdfUrl = (reportType, startDate, endDate) => {
  const base = api.defaults.baseURL || 'http://127.0.0.1:8000';
  const s = startDate ? `&start_date=${startDate}` : '';
  const e = endDate ? `&end_date=${endDate}` : '';
  return `${base}/api/v1/reports/export/pdf?report_type=${reportType}${s}${e}`;
};
