import axios from 'axios';

// Replace 3000 with whatever port your Node.js server.js is running on!
const api = axios.create({
  baseURL: 'http://localhost:5000/api', 
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;