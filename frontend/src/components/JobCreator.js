import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { createJob } from '../store/slices/jobsSlice';
import { addNotification } from '../store/slices/uiSlice';
import { Plus } from 'lucide-react';

const JOB_TYPES = [
  { value: 'text-generation', label: 'Text Generation' },
  { value: 'image-generation', label: 'Image Generation' },
  { value: 'video-generation', label: 'Video Generation' },
  { value: 'model-finetuning', label: 'Model Fine-tuning' },
];

const JobCreator = () => {
  const dispatch = useDispatch();
  const { currentBrand } = useSelector(state => state.brand);
  const { loading } = useSelector(state => state.jobs);

  const [formData, setFormData] = useState({
    type: 'text-generation',
    payload: {
      prompt: '',
      model: 'gpt-3.5-turbo',
      style: 'realistic',
      size: '1024x1024',
      duration: 30,
      quality: 'HD',
      dataset: { name: 'training-data' },
      baseModel: 'gpt-3.5-turbo',
      epochs: 3,
    },
    priority: 0,
    webhookUrl: '',
  });

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.payload.prompt && formData.type !== 'model-finetuning') {
      dispatch(addNotification({
        type: 'error',
        message: 'Prompt is required for this job type',
      }));
      return;
    }

    try {
      const jobData = {
        type: formData.type,
        brand: currentBrand,
        payload: getPayloadForType(formData.type, formData.payload),
        priority: parseInt(formData.priority),
        ...(formData.webhookUrl && { webhookUrl: formData.webhookUrl }),
      };

      await dispatch(createJob(jobData)).unwrap();
      
      dispatch(addNotification({
        type: 'success',
        message: `Job created successfully for ${currentBrand}`,
      }));
      
      // Reset form
      setFormData(prev => ({
        ...prev,
        payload: { ...prev.payload, prompt: '' },
      }));
      
    } catch (error) {
      dispatch(addNotification({
        type: 'error',
        message: `Failed to create job: ${error.message || 'Unknown error'}`,
      }));
    }
  };

  const getPayloadForType = (type, payload) => {
    switch (type) {
      case 'text-generation':
        return {
          prompt: payload.prompt,
          model: payload.model,
        };
      case 'image-generation':
        return {
          prompt: payload.prompt,
          style: payload.style,
          size: payload.size,
        };
      case 'video-generation':
        return {
          prompt: payload.prompt,
          duration: parseInt(payload.duration),
          quality: payload.quality,
        };
      case 'model-finetuning':
        return {
          dataset: payload.dataset,
          baseModel: payload.baseModel,
          epochs: parseInt(payload.epochs),
        };
      default:
        return payload;
    }
  };

  const renderJobSpecificFields = () => {
    switch (formData.type) {
      case 'text-generation':
        return (
          <div className="form-group">
            <label className="label">Model:</label>
            <select
              value={formData.payload.model}
              onChange={(e) => handleInputChange('payload.model', e.target.value)}
              className="select"
            >
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              <option value="gpt-4">GPT-4</option>
              <option value="claude-2">Claude-2</option>
            </select>
          </div>
        );
      
      case 'image-generation':
        return (
          <>
            <div className="form-group">
              <label className="label">Style:</label>
              <select
                value={formData.payload.style}
                onChange={(e) => handleInputChange('payload.style', e.target.value)}
                className="select"
              >
                <option value="realistic">Realistic</option>
                <option value="artistic">Artistic</option>
                <option value="cartoon">Cartoon</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Size:</label>
              <select
                value={formData.payload.size}
                onChange={(e) => handleInputChange('payload.size', e.target.value)}
                className="select"
              >
                <option value="512x512">512x512</option>
                <option value="1024x1024">1024x1024</option>
                <option value="1920x1080">1920x1080</option>
              </select>
            </div>
          </>
        );
      
      case 'video-generation':
        return (
          <>
            <div className="form-group">
              <label className="label">Duration (seconds):</label>
              <input
                type="number"
                value={formData.payload.duration}
                onChange={(e) => handleInputChange('payload.duration', e.target.value)}
                className="input"
                min="1"
                max="300"
              />
            </div>
            <div className="form-group">
              <label className="label">Quality:</label>
              <select
                value={formData.payload.quality}
                onChange={(e) => handleInputChange('payload.quality', e.target.value)}
                className="select"
              >
                <option value="SD">Standard Definition</option>
                <option value="HD">High Definition</option>
                <option value="4K">4K Ultra HD</option>
              </select>
            </div>
          </>
        );
      
      case 'model-finetuning':
        return (
          <>
            <div className="form-group">
              <label className="label">Base Model:</label>
              <select
                value={formData.payload.baseModel}
                onChange={(e) => handleInputChange('payload.baseModel', e.target.value)}
                className="select"
              >
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                <option value="gpt-4">GPT-4</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Epochs:</label>
              <input
                type="number"
                value={formData.payload.epochs}
                onChange={(e) => handleInputChange('payload.epochs', e.target.value)}
                className="input"
                min="1"
                max="10"
              />
            </div>
          </>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="job-creator">
      <h2 className="title">
        <Plus className="icon" />
        Create New Job
      </h2>
      
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label className="label">Job Type:</label>
          <select
            value={formData.type}
            onChange={(e) => handleInputChange('type', e.target.value)}
            className="select"
          >
            {JOB_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {formData.type !== 'model-finetuning' && (
          <div className="form-group">
            <label className="label">Prompt:</label>
            <textarea
              value={formData.payload.prompt}
              onChange={(e) => handleInputChange('payload.prompt', e.target.value)}
              className="textarea"
              rows="3"
              placeholder="Enter your prompt..."
              required
            />
          </div>
        )}

        {renderJobSpecificFields()}

        {/* <div className="form-group">
          <label className="label">Priority (0-10):</label>
          <input
            type="number"
            value={formData.priority}
            onChange={(e) => handleInputChange('priority', e.target.value)}
            className="input"
            min="0"
            max="10"
          />
        </div> */}

        {formData.type === 'model-finetuning' && (
          <div className="form-group">
            <label className="label">Webhook URL (optional):</label>
            <input
              type="url"
              value={formData.webhookUrl}
              onChange={(e) => handleInputChange('webhookUrl', e.target.value)}
              className="input"
              placeholder="https://your-webhook-url.com/callback"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="button button-primary"
        >
          {loading ? 'Creating...' : 'Create Job'}
        </button>
      </form>
    </div>
  );
};

export default JobCreator;
