import api from './api';

const favoriteService = {
  ids: () => api.get('/favorites/ids').then((response) => response.data.ids || []),
  add: (productId) => api.post(`/favorites/${productId}`).then((response) => response.data),
  remove: (productId) => api.delete(`/favorites/${productId}`).then((response) => response.data),
};

export default favoriteService;
