import { apiClient } from './apiClient';

export const getAdminStats = async () => (await apiClient.get('/admin/stats')).data;
