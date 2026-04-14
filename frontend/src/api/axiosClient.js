import axios from 'axios';

const axiosClient = axios.create({
    baseURL: 'http://localhost:8080/tmdemo1',
    headers: {
        'Content-Type': 'application/json'
    }
});

axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axiosClient.interceptors.response.use((response) => {
    if (response.data && response.data.code === 200) {
        return response.data.result;
    }
    return response.data;
}, (error) => {
    console.error("API Error:", error.response?.data?.message || error.message);
    return Promise.reject(error);
});

export default axiosClient;
