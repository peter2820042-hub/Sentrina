// Global fetch interceptor to inject JWT tokens and handle 401 Unauthorized

const originalFetch = window.fetch;

window.fetch = async (input, init) => {
  let url = input;
  if (input instanceof Request) {
    url = input.url;
  }
  
  // Only intercept relative /api/ calls
  if (typeof url === 'string' && url.startsWith('/api/')) {
    const token = sessionStorage.getItem('jwt_token');
    
    if (token) {
      init = init || {};
      init.headers = {
        ...init.headers,
        'Authorization': `Bearer ${token}`
      };
    }
  }
  
  const response = await originalFetch(input, init);
  
  // If the server explicitly rejects the token
  const isBlockLotLookup = typeof url === 'string' && url.includes('/api/check-block-lot');
  if (
    response.status === 401 &&
    !url.includes('/login') &&
    !url.includes('/register') &&
    !isBlockLotLookup
  ) {
    // Dispatch a custom event so the App component can trigger a logout
    window.dispatchEvent(new CustomEvent('unauthorized_session'));
  }
  
  return response;
};
