import { apiClient } from './apiClient';

export const login = async (credentials) => (await apiClient.post('/auth/login', credentials)).data;

export const register = async (details) => (await apiClient.post('/auth/register', details)).data;

export const fetchCurrentUser = async () => (await apiClient.get('/auth/me')).data.user;
