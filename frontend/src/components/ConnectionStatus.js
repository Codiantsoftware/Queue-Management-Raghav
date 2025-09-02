import React from 'react';
import { useSelector } from 'react-redux';
import { Wifi, WifiOff, AlertCircle, Loader } from 'lucide-react';

const ConnectionStatus = () => {
  const { connectionStatus, isConnected } = useSelector(state => state.ui);

  const getStatusInfo = () => {
    switch (connectionStatus) {
      case 'connecting':
        return {
          icon: <Loader className="icon spin" />,
          text: 'Connecting...',
          className: 'status-connecting',
        };
      case 'connected':
        return {
          icon: <Wifi className="icon" />,
          text: 'Connected',
          className: 'status-connected',
        };
      case 'disconnected':
        return {
          icon: <WifiOff className="icon" />,
          text: 'Disconnected',
          className: 'status-disconnected',
        };
      case 'error':
        return {
          icon: <AlertCircle className="icon" />,
          text: 'Connection Error',
          className: 'status-error',
        };
      default:
        return {
          icon: <WifiOff className="icon" />,
          text: 'Unknown',
          className: 'status-unknown',
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <div className={`connection-status ${statusInfo.className}`}>
      {statusInfo.icon}
      <span className="status-text">{statusInfo.text}</span>
    </div>
  );
};

export default ConnectionStatus;
