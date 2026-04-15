import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';

const ProgressDashboard = ({ user, onBack, onLogout }) => {
    const [progressData, setProgressData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    const fetchProgress = async () => {
        try {
            const response = await fetch("http://127.0.0.1:8001/progress", {
                headers: {
                    "Authorization": `Bearer ${user.token}`
                }
            });

            if (response.status === 401) {
                alert("Session expired or invalid. Please log in again.");
                onLogout();
                return;
            }
            const data = await response.json();
            setProgressData(data);
        } catch (error) {
            console.error("Failed to fetch progress", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProgress();
    }, []);

    const updateStatus = async (courseId, key, value) => {
        try {
            const formData = new URLSearchParams();
            if (key === 'status') formData.append('status', value);
            if (key === 'is_selected') formData.append('is_selected', value);

            await fetch(`http://127.0.0.1:8001/progress/${courseId}`, {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${user.token}`,
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: formData
            });
            fetchProgress(); // Refresh data
        } catch (error) {
            console.error("Failed to update status", error);
        }
    };

    const handleDownloadATS = async () => {
        setGenerating(true);
        try {
            const response = await fetch("http://127.0.0.1:8001/generate-ats-resume", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${user.token}`
                }
            });

            if (!response.ok) {
                const err = await response.json();
                alert(`Error: ${err.detail}`);
                return;
            }

            const data = await response.json();
            const resumeText = data.refined_resume_markdown;

            // Generate PDF
            const doc = new jsPDF();
            const pageWidth = 210;
            const margin = 15; // Compact margin
            const maxLineWidth = pageWidth - margin * 2;

            let y = 15; // Start higher up

            const splitLines = resumeText.split('\n');

            // --- Colors ---
            const darkBlue = [26, 54, 93]; // #1a365d
            const textBlack = [33, 37, 41]; // #212529
            const accentGray = [108, 117, 125]; // #6c757d

            splitLines.forEach(line => {
                if (y > 285) { // Leave very small bottom buffer
                    doc.addPage();
                    y = 15;
                }

                line = line.trim();

                if (line.startsWith('# ')) {
                    // Title (Name)
                    doc.setFillColor(...darkBlue); // Header bg
                    doc.rect(0, 0, pageWidth, 40, 'F'); // Top banner

                    doc.setTextColor(255, 255, 255);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(24);
                    const text = line.replace(/^#\s+/, '');
                    doc.text(text.toUpperCase(), pageWidth / 2, 25, { align: "center" });

                    y = 50; // Reset Y below banner
                    doc.setTextColor(...textBlack); // Reset text color

                } else if (line.startsWith('## ')) {
                    // Section Headers
                    y += 4; // Space before header
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(12);
                    doc.setTextColor(...darkBlue);

                    const text = line.replace(/^##\s+/, '').toUpperCase();
                    doc.text(text, margin, y);

                    // Elegant Underline
                    doc.setDrawColor(...darkBlue);
                    doc.setLineWidth(0.5);
                    doc.line(margin, y + 2, pageWidth - margin, y + 2);

                    y += 8; // Space after header
                    doc.setTextColor(...textBlack);

                } else if (line.startsWith('### ')) {
                    // Sub Headers (Job Titles, etc)
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(11);
                    const text = line.replace(/^###\s+/, '');
                    doc.text(text, margin, y);
                    y += 5;

                } else if (line.startsWith('- ') || line.startsWith('* ')) {
                    // Bullet Points
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(10); // Compact font size

                    const text = line.replace(/^[-*]\s+/, '').replace(/\*\*/g, '');
                    const splitText = doc.splitTextToSize(text, maxLineWidth - 5);

                    doc.text("•", margin + 2, y); // Indented bullet
                    doc.text(splitText, margin + 6, y);

                    y += (splitText.length * 4.5) + 1; // Tighter line height

                } else if (line === '') {
                    // Spacer
                    y += 2; // Smaller spacer

                } else {
                    // Normal text
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(10);

                    const cleanLine = line.replace(/\*\*/g, '');
                    const splitText = doc.splitTextToSize(cleanLine, maxLineWidth);

                    doc.text(splitText, margin, y);
                    y += (splitText.length * 4.5);
                }
            });

            doc.save("Smart_Analyser_ATS_Resume.pdf");

        } catch (error) {
            alert("Failed to generate resume. Please try again.");
            console.error(error);
        } finally {
            setGenerating(false);
        }
    };

    if (loading) return <div className="spinner"></div>;

    const score = progressData ? progressData.score : 0;
    const isUnlocked = score >= 60;

    return (
        <div className="progress-dashboard fade-in">
            <button className="btn-glass-action" onClick={onBack} style={{ marginBottom: '20px' }}>
                ⬅ Back to Analysis
            </button>

            <div className="card header-card" style={{ textAlign: 'center' }}>
                <h2>Your Learning Journey</h2>
                <div className="progress-circle" style={{
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    border: '8px solid #334155',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '20px auto',
                    position: 'relative',
                    background: `conic-gradient(#10b981 ${score * 3.6}deg, #334155 0deg)`
                }}>
                    <div style={{
                        width: '100px',
                        height: '100px',
                        borderRadius: '50%',
                        background: '#1e293b',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <span style={{ fontSize: '2rem', fontWeight: 'bold', color: '#fff' }}>{score}%</span>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Readiness</span>
                    </div>
                </div>
                <p>Completed: {progressData?.completed} / {progressData?.total_courses} (Selected)</p>

                {isUnlocked ? (
                    <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid #10b981' }}>
                        <h3 style={{ color: '#10b981', margin: '0 0 10px 0' }}>🎉 ATS Resume Unlocked!</h3>
                        <p>You have reached 60% readiness. You can now generate your optimized resume.</p>
                        <button
                            className="btn-primary-glow"
                            style={{ width: '100%' }}
                            onClick={handleDownloadATS}
                            disabled={generating}
                        >
                            {generating ? "✨ Generating Resume..." : "📄 Download ATS-Friendly Resume"}
                        </button>
                    </div>
                ) : (
                    <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                        <h3 style={{ color: '#ef4444', margin: '0 0 10px 0' }}>🔒 ATS Resume Locked</h3>
                        <p>Complete {Math.ceil((progressData?.total_selected || progressData?.total_courses || 0) * 0.6) - progressData?.completed} more courses to unlock.</p>
                    </div>
                )}
            </div>

            <div className="courses-list" style={{ marginTop: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3>📚 Your Recommended Courses</h3>
                    {progressData?.courses.length > 0 && (
                        <button
                            onClick={async () => {
                                if (window.confirm("Are you sure you want to clear all courses? This cannot be undone.")) {
                                    try {
                                        await fetch("http://127.0.0.1:8001/progress/clear", {
                                            method: "DELETE",
                                            headers: { "Authorization": `Bearer ${user.token}` }
                                        });
                                        fetchProgress();
                                    } catch (e) {
                                        console.error(e);
                                    }
                                }
                            }}
                            className="btn-glass-action danger"
                            style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                        >
                            🗑️ Clear All Courses
                        </button>
                    )}
                </div>
                {progressData?.courses.map(course => (
                    <div key={course.id} className="card course-item" style={{ marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', opacity: course.is_selected ? 1 : 0.6 }}>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <input
                                type="checkbox"
                                checked={course.is_selected}
                                onChange={(e) => updateStatus(course.id, 'is_selected', e.target.checked)}
                                style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                                title="Include in Progress"
                            />
                            <div>
                                <h4 style={{ margin: '0 0 5px 0' }}>{course.course_name}</h4>
                                <span className="platform-badge">{course.course_provider}</span>
                                <a href={course.course_url} target="_blank" rel="noopener noreferrer" style={{ marginLeft: '10px', color: '#6366f1' }}>Link ↗</a>
                            </div>
                        </div>

                        <div className="status-controls">
                            <select
                                value={course.status}
                                onChange={(e) => updateStatus(course.id, 'status', e.target.value)}
                                className={`status-select status-${course.status}`}
                            >
                                <option value="not_started">⚪ Not Started</option>
                                <option value="in_progress">🔵 In Progress</option>
                                <option value="completed">✅ Completed</option>
                            </select>
                        </div>
                    </div>
                ))}
                {progressData?.courses.length === 0 && (
                    <p style={{ textAlign: 'center', color: '#94a3b8' }}>No courses yet. Run an analysis to get recommendations!</p>
                )}
            </div>
        </div>
    );
};

export default ProgressDashboard;
