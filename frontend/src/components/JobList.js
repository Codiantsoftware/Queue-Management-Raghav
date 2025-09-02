import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchJobsByBrand } from '../store/slices/jobsSlice';
import JobItem from './JobItem';
import { RefreshCw, Briefcase } from 'lucide-react';

const JobList = () => {
  const dispatch = useDispatch();
  const { currentBrand } = useSelector(state => state.brand);
  const { jobsByBrand, loading } = useSelector(state => state.jobs);

  const jobs = jobsByBrand[currentBrand] || [];

  useEffect(() => {
    dispatch(fetchJobsByBrand(currentBrand));
  }, [dispatch, currentBrand]);

  const handleRefresh = () => {
    dispatch(fetchJobsByBrand(currentBrand));
  };

  const getJobsByStatus = (status) => {
    return jobs.filter(job => job.status === status || job.state === status);
  };

  const activeJobs = jobs.filter(job => 
    ['active', 'waiting', 'paused'].includes(job.status) || 
    ['active', 'waiting', 'paused'].includes(job.state)
  );
  const completedJobs = getJobsByStatus('completed');
  const failedJobs = getJobsByStatus('failed');
  const cancelledJobs = getJobsByStatus('cancelled');

  return (
    <div className="job-list">
      <div className="job-list-header">
        <h2 className="title">
          <Briefcase className="icon" />
          Jobs for {currentBrand}
        </h2>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="button button-secondary"
        >
          <RefreshCw className={`icon ${loading ? 'spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="job-list-content">
        {jobs.length === 0 && !loading ? (
          <div className="empty-state">
            <p>No jobs found for {currentBrand}</p>
            <p className="text-sm">Create a new job to get started!</p>
          </div>
        ) : (
          <div className="job-sections">
          {activeJobs.length > 0 && (
            <div className="job-section">
              <h3 className="section-title">Active Jobs ({activeJobs.length})</h3>
              <div className="job-grid">
                {activeJobs.map(job => (
                  <JobItem key={job.id} job={job} />
                ))}
              </div>
            </div>
          )}

          {completedJobs.length > 0 && (
            <div className="job-section">
              <h3 className="section-title">Completed Jobs ({completedJobs.length})</h3>
              <div className="job-grid">
                {completedJobs.slice(0, 10).map(job => (
                  <JobItem key={job.id} job={job} />
                ))}
              </div>
            </div>
          )}

          {failedJobs.length > 0 && (
            <div className="job-section">
              <h3 className="section-title">Failed Jobs ({failedJobs.length})</h3>
              <div className="job-grid">
                {failedJobs.slice(0, 5).map(job => (
                  <JobItem key={job.id} job={job} />
                ))}
              </div>
            </div>
          )}

          {cancelledJobs.length > 0 && (
            <div className="job-section">
              <h3 className="section-title">Cancelled Jobs ({cancelledJobs.length})</h3>
              <div className="job-grid">
                {cancelledJobs.slice(0, 5).map(job => (
                  <JobItem key={job.id} job={job} />
                ))}
              </div>
            </div>
          )}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobList;
