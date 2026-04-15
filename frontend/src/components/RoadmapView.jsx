import React from 'react';

const RoadmapView = ({ roadmap, onBack }) => {
    if (!roadmap) {
        return (
            <div className="results-container fade-in">
                <div className="header-card">
                    <h2>Career Roadmap</h2>
                    <button className="btn-glass-action" onClick={onBack}>⬅ Back</button>
                </div>
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <h3>⚠️ Roadmap Not Available</h3>
                    <p>The AI didn't generate a roadmap for this analysis. Please try analyzing the resume again.</p>
                </div>
            </div>
        );
    }

    const phases = [
        { id: 'day_30', title: '📅 Day 0-30: Foundations', color: '#10b981' },
        { id: 'day_60', title: '📅 Day 31-60: Advanced Concepts', color: '#f59e0b' },
        { id: 'day_90', title: '📅 Day 61-90: Mastery & Projects', color: '#8b5cf6' }
    ];

    return (
        <div className="results-container fade-in">
            <div className="header-card">
                <h2>Career Roadmap</h2>
                <button className="btn-glass-action" onClick={onBack}>
                    ⬅ Back to Analysis
                </button>
            </div>

            <div className="roadmap-grid">
                {phases.map((phase) => (
                    <div key={phase.id} className="card roadmap-card" style={{ borderTop: `4px solid ${phase.color}` }}>
                        <h3 style={{ color: phase.color }}>{phase.title}</h3>
                        <ul className="roadmap-list">
                            {roadmap[phase.id] && roadmap[phase.id].map((task, idx) => (
                                <li key={idx} className="roadmap-item">
                                    <span className="check-icon">⚡</span>
                                    <span>{task}</span>
                                </li>
                            ))}
                            {(!roadmap[phase.id] || roadmap[phase.id].length === 0) && (
                                <li className="text-muted">No tasks generated for this phase.</li>
                            )}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RoadmapView;
