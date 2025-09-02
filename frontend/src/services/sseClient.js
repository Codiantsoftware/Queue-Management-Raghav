import { updateJobFromSSE } from '../store/slices/jobsSlice';
import { setConnectionStatus, addNotification } from '../store/slices/uiSlice';

class SSEClient {
  constructor(store) {
    this.store = store;
    this.eventSource = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.currentBrand = null;
  }

  connect(brand) {
    if (this.currentBrand === brand && this.eventSource?.readyState === EventSource.OPEN) {
      return; // Already connected to this brand
    }

    this.disconnect();
    this.currentBrand = brand;
    
    const sseUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:3001/api'}/sse/events/${brand}`;
    
    console.log(`Connecting to SSE: ${sseUrl}`);
    this.store.dispatch(setConnectionStatus('connecting'));
    
    this.eventSource = new EventSource(sseUrl);
    
    this.eventSource.onopen = () => {
      console.log('SSE connection opened');
      this.store.dispatch(setConnectionStatus('connected'));
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000;
    };
    
    this.eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleSSEMessage(data);
      } catch (error) {
        console.error('Failed to parse SSE message:', error);
      }
    };
    
    this.eventSource.onerror = (error) => {
      console.error('SSE connection error:', error);
      this.store.dispatch(setConnectionStatus('error'));
      
      if (this.eventSource?.readyState === EventSource.CLOSED) {
        this.scheduleReconnect();
      }
    };
  }

  handleSSEMessage(data) {
    switch (data.type) {
      case 'connected':
        console.log('SSE connected:', data.message);
        this.store.dispatch(addNotification({
          type: 'success',
          message: data.message,
        }));
        break;
        
      case 'heartbeat':
        console.log('SSE heartbeat received');
        break;
        
      case 'job-update':
        console.log('Job update received:', data.data);
        this.store.dispatch(updateJobFromSSE(data.data));
        
        // Show notification for important status changes
        if (['completed', 'failed', 'cancelled', 'paused'].includes(data.data.status)) {
          this.store.dispatch(addNotification({
            type: data.data.status === 'completed' ? 'success' : 
                  data.data.status === 'failed' ? 'error' : 
                  data.data.status === 'paused' ? 'info' : 'info',
            message: `Job ${data.data.id} ${data.data.status}`,
            jobId: data.data.id,
          }));
        }
        break;
        
      default:
        console.log('Unknown SSE message type:', data.type);
    }
  }

  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      this.store.dispatch(setConnectionStatus('disconnected'));
      return;
    }

    this.reconnectAttempts++;
    console.log(`Scheduling reconnection attempt ${this.reconnectAttempts} in ${this.reconnectDelay}ms`);
    
    setTimeout(() => {
      if (this.currentBrand) {
        this.connect(this.currentBrand);
      }
    }, this.reconnectDelay);
    
    // Exponential backoff with jitter
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000) + Math.random() * 1000;
  }

  disconnect() {
    if (this.eventSource) {
      console.log('Disconnecting SSE');
      this.eventSource.close();
      this.eventSource = null;
    }
    this.store.dispatch(setConnectionStatus('disconnected'));
  }

  isConnected() {
    return this.eventSource?.readyState === EventSource.OPEN;
  }
}

export default SSEClient;
