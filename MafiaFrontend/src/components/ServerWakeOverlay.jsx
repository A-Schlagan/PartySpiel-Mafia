import React from 'react';

export default function ServerWakeOverlay() {
  return (
    <div className="server-wake-overlay" role="status">
      <div className="server-wake-spinner" />
      <p>Please wait, the server is waking up.<br />This may take up to 40 seconds.</p>
    </div>
  );
}
