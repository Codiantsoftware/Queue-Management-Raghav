import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { removeNotification } from '../store/slices/uiSlice';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

const NotificationCenter = () => {
  const dispatch = useDispatch();
  const notifications = useSelector(state => state.ui.notifications);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="icon text-green-500" />;
      case 'error':
        return <XCircle className="icon text-red-500" />;
      case 'warning':
        return <AlertCircle className="icon text-yellow-500" />;
      case 'info':
      default:
        return <Info className="icon text-blue-500" />;
    }
  };

  const getNotificationClass = (type) => {
    switch (type) {
      case 'success':
        return 'notification-success';
      case 'error':
        return 'notification-error';
      case 'warning':
        return 'notification-warning';
      case 'info':
      default:
        return 'notification-info';
    }
  };

  const handleDismiss = (notificationId) => {
    dispatch(removeNotification(notificationId));
  };

  // Auto-dismiss notifications after 5 seconds
  useEffect(() => {
    const timers = notifications.map(notification => {
      if (notification.type !== 'error') { // Keep error notifications until manually dismissed
        return setTimeout(() => {
          dispatch(removeNotification(notification.id));
        }, 5000);
      }
      return null;
    });

    return () => {
      timers.forEach(timer => {
        if (timer) clearTimeout(timer);
      });
    };
  }, [notifications, dispatch]);

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="notification-center">
      {notifications.map(notification => (
        <div
          key={notification.id}
          className={`notification ${getNotificationClass(notification.type)}`}
        >
          <div className="notification-content">
            {getNotificationIcon(notification.type)}
            <div className="notification-message">
              <p>{notification.message}</p>
              {notification.jobId && (
                <p className="notification-meta">Job ID: {notification.jobId}</p>
              )}
            </div>
          </div>
          <button
            onClick={() => handleDismiss(notification.id)}
            className="notification-dismiss"
          >
            <X className="icon" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default NotificationCenter;
