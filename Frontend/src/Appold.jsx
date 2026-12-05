import React, { useEffect } from 'react';

function App() {
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/health`)
      .then(res => res.json())
      .then(data => console.log("Backend Response:", data))
      .catch(err => console.error("Error connecting to backend:", err));
  }, []);

  return (
    <div>
      <h1>Frontend ↔ Backend Test</h1>
      <p>Open browser console to see backend response</p>
    </div>
  );
}

export default App;
