import React from 'react';

const Login = () => {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div style={{ border: '1px solid #ccc', padding: '2rem', borderRadius: '8px' }}>
        <h2>Login</h2>
        <input type="text" placeholder="Username" style={{ display: 'block', marginBottom: '1rem' }} />
        <button onClick={() => alert('Check the "isAuthenticated" variable in App.tsx')}>Login</button>
      </div>
    </div>
  );
};

export default Login;