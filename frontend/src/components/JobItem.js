import React, { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { cancelJob, pauseJob, playJob, retryJob } from '../store/slices/jobsSlice';
import { addNotification, setLoading } from '../store/slices/uiSlice';
import { 
  Play, 
  Pause, 
  CheckCircle, 
  XCircle, 
  RotateCcw, 
  X,
  Clock,
  AlertTriangle
} from 'lucide-react';

const JobItem = ({ job }) => {
  const dispatch = useDispatch();
  const { loading } = useSelector(state => state.ui);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'waiting':
        return <Clock className="icon text-yellow-500" />;
      case 'active':
        return <Play className="icon text-blue-500" />;
      case 'paused':
        return <Pause className="icon text-orange-500" />;
      case 'completed':
        return <CheckCircle className="icon text-green-500" />;
      case 'failed':
        return <XCircle className="icon text-red-500" />;
      case 'cancelled':
        return <X className="icon text-gray-500" />;
      default:
        return <AlertTriangle className="icon text-orange-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'waiting':
        return 'bg-yellow-100 text-yellow-800';
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'paused':
        return 'bg-orange-100 text-orange-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-orange-100 text-orange-800';
    }
  };

  const handleCancel = async () => {
    if (!['waiting', 'active'].includes(job.status) && !['waiting', 'active'].includes(job.state)) {
      return;
    }

    try {
      await dispatch(cancelJob({ type: job.type, jobId: job.id })).unwrap();
      dispatch(addNotification({
        type: 'success',
        message: `Job ${job.id} cancelled successfully`,
      }));
    } catch (error) {
      dispatch(addNotification({
        type: 'error',
        message: `Failed to cancel job: ${error.message}`,
      }));
    }
  };

  const handleRetry = async () => {
    if (job.status !== 'failed' && job.state !== 'failed') {
      return;
    }

    try {
      await dispatch(retryJob({ type: job.type, jobId: job.id })).unwrap();
      dispatch(addNotification({
        type: 'success',
        message: `Job ${job.id} retried successfully`,
      }));
    } catch (error) {
      dispatch(addNotification({
        type: 'error',
        message: `Failed to retry job: ${error.message}`,
      }));
    }
  };

  const handlePause = async () => {
    console.log(`Attempting to pause job ${job.id} with status: ${status}`);
    
    if (status !== 'active') {
      console.log(`Cannot pause job ${job.id} - status is ${status}, not active`);
      return;
    }

    if (isPausing) {
      console.log(`Already pausing job ${job.id}, ignoring click`);
      return;
    }

    try {
      console.log(`Dispatching pauseJob for ${job.id}`);
      dispatch(setLoading({ key: 'pauseJob', jobId: job.id, value: true }));
      
      await dispatch(pauseJob({ type: job.type, jobId: job.id })).unwrap();
      
      dispatch(addNotification({
        type: 'success',
        message: `Job ${job.id} paused successfully`,
      }));
    } catch (error) {
      console.error(`Failed to pause job ${job.id}:`, error);
      dispatch(addNotification({
        type: 'error',
        message: `Failed to pause job: ${error.message}`,
      }));
    } finally {
      dispatch(setLoading({ key: 'pauseJob', jobId: job.id, value: false }));
    }
  };

  const handlePlay = async () => {
    console.log(`Attempting to resume job ${job.id} with status: ${status}`);
    
    if (status !== 'paused') {
      console.log(`Cannot resume job ${job.id} - status is ${status}, not paused`);
      return;
    }

    if (isPlaying) {
      console.log(`Already resuming job ${job.id}, ignoring click`);
      return;
    }

    try {
      console.log(`Dispatching playJob for ${job.id}`);
      dispatch(setLoading({ key: 'playJob', jobId: job.id, value: true }));
      
      await dispatch(playJob({ type: job.type, jobId: job.id })).unwrap();
      
      dispatch(addNotification({
        type: 'success',
        message: `Job ${job.id} resumed successfully`,
      }));
    } catch (error) {
      console.error(`Failed to resume job ${job.id}:`, error);
      dispatch(addNotification({
        type: 'error',
        message: `Failed to resume job: ${error.message}`,
      }));
    } finally {
      dispatch(setLoading({ key: 'playJob', jobId: job.id, value: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const formatJobType = (type) => {
    return type.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const renderJobResult = (jobType, result) => {
    switch (jobType) {
      case 'text-generation':
        return (
          <div className="text-result">
            <p className="generated-text">{result.text}</p>
            {result.model && (
              <div className="result-meta">
                <small>Model: {result.model} | Tokens: {result.tokensUsed || 'N/A'} | Time: {result.processingTime}</small>
              </div>
            )}
          </div>
        );

      case 'image-generation':
        return (
          <div className="image-result">
            <img 
              src={result.imageUrl || 'https://picsum.photos/400/300?random=' + Math.floor(Math.random() * 1000)} 
              alt="Generated content" 
              className="generated-image"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=400&h=300&q=80';
              }}
            />
            {result.style && (
              <div className="result-meta">
                <small>Style: {result.style} | Size: {result.size} | Time: {result.processingTime}</small>
              </div>
            )}
          </div>
        );

      case 'video-generation':
        return (
          <div className="video-result">
            <video 
              controls 
              className="generated-video"
              poster="https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300&q=80"
            >
              <source 
                src={result.videoUrl || 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4'} 
                type="video/mp4" 
              />
              <source 
                src={result.videoUrl || 'https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4'} 
                type="video/mp4" 
              />
              Your browser does not support the video tag.
            </video>
            {result.duration && (
              <div className="result-meta">
                <small>Duration: {result.duration}s | Quality: {result.quality} | Time: {result.processingTime}</small>
              </div>
            )}
          </div>
        );

      case 'model-finetuning':
        return (
          <div className="model-result">
            <div className="model-info">
              <p><strong>Model ID:</strong> {result.modelId}</p>
              <p><strong>Base Model:</strong> {result.baseModel}</p>
              <p><strong>Accuracy:</strong> {(result.accuracy * 100).toFixed(1)}%</p>
              <p><strong>Dataset:</strong> {result.dataset}</p>
              <p><strong>Epochs:</strong> {result.epochs}</p>
            </div>
            {result.processingTime && (
              <div className="result-meta">
                <small>Processing Time: {result.processingTime}</small>
              </div>
            )}
          </div>
        );

      default:
        return <pre className="result-text">{JSON.stringify(result, null, 2)}</pre>;
    }
  };

  // Destructure the nested data structure
  const jobData = job.data || {};
  const status = job.status || job.state || jobData.status || 'unknown';
  const progress = job.progress || jobData.progress || 0;
  const brand = jobData.brand || job.brand || 'Unknown';
  const payload = jobData.payload || job.payload || {};
  const result = job.returnvalue || job.result || jobData.result;
  const error = job.error || job.failedReason || jobData.error;
  
  // Memoized button states that will trigger re-render when status changes
  const canCancel = useMemo(() => ['waiting', 'active', 'paused'].includes(status), [status]);
  const canPause = useMemo(() => status === 'active', [status]);
  const canPlay = useMemo(() => status === 'paused', [status]);
  const canRetry = useMemo(() => status === 'failed', [status]);
  
  // Loading states
  const isCancelling = loading.cancelJob?.[job.id];
  const isPausing = loading.pauseJob?.[job.id];
  const isPlaying = loading.playJob?.[job.id];
  const isRetrying = loading.retryJob?.[job.id];
  
  // Debug logging
  console.log(`JobItem ${job.id}: status=${status}, canPause=${canPause}, canPlay=${canPlay}, isPausing=${isPausing}, isPlaying=${isPlaying}`);

  return (
    <div className="job-item">
      <div className="job-header">
        <div className="job-title">
          {getStatusIcon(status)}
          <span className="job-id">#{job.id}</span>
          <span className={`status-badge ${getStatusColor(status)}`}>
            {status.toUpperCase()}
          </span>
        </div>
        <div className="job-actions">
          {canPause && (
            <button
              onClick={handlePause}
              disabled={isPausing}
              className="action-button pause-button"
              title="Pause Job"
            >
              <Pause className="icon" />
            </button>
          )}
          {canPlay && (
            <button
              onClick={handlePlay}
              disabled={isPlaying}
              className="action-button play-button"
              title="Resume Job"
            >
              <Play className="icon" />
            </button>
          )}
          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={isCancelling}
              className="action-button cancel-button"
              title="Cancel Job"
            >
              <X className="icon" />
            </button>
          )}
          {canRetry && (
            <button
              onClick={handleRetry}
              disabled={isRetrying}
              className="action-button retry-button"
              title="Retry Job"
            >
              <RotateCcw className="icon" />
            </button>
          )}
        </div>
      </div>

      <div className="job-details">
        <div className="job-meta">
          <span className="meta-item">
            <strong>Type:</strong> {formatJobType(job.type)}
          </span>
          <span className="meta-item">
            <strong>Brand:</strong> {brand}
          </span>
          <span className="meta-item">
            <strong>Created:</strong> {formatDate(job.createdAt)}
          </span>
        </div>

        {(status === 'active' || status === 'paused') && (
          <div className="progress-section">
            <div className="progress-header">
              <span>Progress: {progress}% {status === 'paused' && '(Paused)'}</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {payload.prompt && (
          <div className="job-payload">
            <strong>Prompt:</strong>
            <p className="prompt-text">{payload.prompt}</p>
          </div>
        )}

        {result && (
          <div className="job-result">
            <strong>Result:</strong>
            {renderJobResult(job.type, result)}
          </div>
        )}

        {error && (
          <div className="job-error">
            <strong>Error:</strong>
            <p className="error-text">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobItem;
