import React from 'react';

const JobsView = ({ jobs, onBack }) => {
    if (!jobs || jobs.length === 0) {
        return (
            <div className="results-container fade-in">
                <div className="header-card">
                    <h2>Job Opportunities</h2>
                    <button className="download-btn" onClick={onBack}>⬅ Back</button>
                </div>
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <h3>⚠️ No Jobs Found</h3>
                    <p>The AI didn't recommend specific jobs. Try analyzing the resume again.</p>
                </div>
            </div>
        );
    }

    const openSearch = (platform, keywords) => {
        let url = "";
        const query = encodeURIComponent(keywords);
        if (platform === 'linkedin') {
            url = `https://www.linkedin.com/jobs/search/?keywords=${query}`;
        } else if (platform === 'indeed') {
            url = `https://www.indeed.com/jobs?q=${query}`;
        } else if (platform === 'naukri') {
            url = `https://www.naukri.com/mnj/keyword-search/${keywords.replace(/ /g, "-")}-jobs`;
        }
        window.open(url, '_blank');
    };

    return (
        <div className="results-container fade-in">
            <div className="header-card">
                <h2>🎯 Recommended Job Roles & Openings</h2>
                <button className="download-btn" onClick={onBack}>
                    ⬅ Back to Analysis
                </button>
            </div>

            <div className="jobs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginTop: '20px' }}>
                {jobs.map((job, idx) => (
                    <div key={idx} className="card job-card" style={{ borderLeft: '5px solid #3b82f6', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <h3>{job.job_title}</h3>
                        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                            Search Keywords: <span style={{ color: '#fff' }}>{job.search_keywords}</span>
                        </p>

                        <div className="job-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <button
                                onClick={() => openSearch('linkedin', job.search_keywords)}
                                style={{ background: '#0a66c2', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                Apply on LinkedIn
                            </button>
                            <button
                                onClick={() => openSearch('indeed', job.search_keywords)}
                                style={{ background: '#2557a7', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                Apply on Indeed
                            </button>
                            <button
                                onClick={() => openSearch('naukri', job.search_keywords)}
                                style={{ background: '#ff725e', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                Apply on Naukri
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default JobsView;
