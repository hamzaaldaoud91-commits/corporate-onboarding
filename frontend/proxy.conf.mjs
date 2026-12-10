export default {
  '/api': {
    target: process.env.API_URL ?? 'http://localhost:5210',
    secure: false,
    changeOrigin: true,
  },
};
