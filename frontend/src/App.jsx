import { useState, useEffect } from 'react'
import ResultsDashboard from './components/ResultsDashboard'
import RoadmapView from './components/RoadmapView'
import JobsView from './components/JobsView'
import AuthView from './components/AuthView'
import ProgressDashboard from './components/ProgressDashboard'
import './index.css'

function App() {
    const [user, setUser] = useState(null)
    const [file, setFile] = useState(null)
    const [jobDescription, setJobDescription] = useState("")
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState(null)
    const [error, setError] = useState("")
    const [currentView, setCurrentView] = useState("dashboard") // dashboard | roadmap | jobs

    // Check for stored token on load
    useEffect(() => {
        const token = localStorage.getItem('token');
        const username = localStorage.getItem('username');
        if (token && username) {
            setUser({ username, token });
        }
    }, []);

    const handleLogin = (token, username) => {
        localStorage.setItem('token', token);
        localStorage.setItem('username', username);
        setUser({ username, token });
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        setUser(null);
        setResult(null);
        setCurrentView("dashboard");
    };

    const handleFileChange = (e) => {
        setFile(e.target.files[0])
    }

    const handleAnalyze = async () => {
        if (!file || !jobDescription) {
            setError("Please upload a resume and provide a job description.")
            return
        }
        setError("")
        setLoading(true)
        setResult(null)
        setLoading(true)
        setResult(null)
        setCurrentView("dashboard")

        const formData = new FormData()
        formData.append("resume", file)
        formData.append("job_description", jobDescription)

        if (user) {
            formData.append("token", user.token);
        }

        try {
            const response = await fetch("http://127.0.0.1:8001/analyze", {
                method: "POST",
                body: formData,
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || "Analysis failed. Please check backend logs.");
            }

            const data = await response.json()
            if (data.error) {
                setError(data.detail || data.error);
            } else {
                setResult(data)
            }
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="app-container">
            <nav className="app-navbar">
                <div className="brand-container">
                    <img src="/logo.png" alt="ResuNexa Logo" className="app-logo" />
                    <div className="brand-text">
                        <h1>ResuNexa</h1>
                        <p>AI Resume Analyzer</p>
                    </div>
                </div>
                {user && (
                    <div className="nav-controls">
                        <button className="btn-glass-action" onClick={() => setCurrentView("progress")} style={{ marginRight: '15px' }}>
                            📊 My Progress
                        </button>
                        <span style={{ marginRight: '15px', color: '#a5b4fc' }}>👤 {user.username}</span>
                        <button className="btn-glass-action danger" onClick={handleLogout} style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
                            Logout
                        </button>
                    </div>
                )}
            </nav>

            {!user ? (
                <AuthView onLogin={handleLogin} />
            ) : (
                <div className="glass-panel">

                    {currentView === "progress" && (
                        <ProgressDashboard user={user} onBack={() => { setCurrentView("dashboard"); }} onLogout={handleLogout} />
                    )}

                    {currentView !== "progress" && !result && !loading && (
                        <section className="input-section">
                            <h2 style={{
                                marginBottom: '30px',
                                textAlign: 'center',
                                fontSize: '2.5rem',
                                fontWeight: '800',
                                background: 'linear-gradient(135deg, #a5b4fc 0%, #c4b5fd 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                filter: 'drop-shadow(0 2px 10px rgba(99, 102, 241, 0.3))',
                                letterSpacing: '-0.02em'
                            }}>AI Resume Analyzer</h2>
                            <p style={{
                                textAlign: 'center',
                                color: '#94a3b8',
                                fontSize: '1.1rem',
                                marginTop: '-20px',
                                marginBottom: '10px'
                            }}>Optimise your career path with AI-driven insights</p>
                            <div className="upload-box">
                                <label htmlFor="resume-upload" className="upload-label">
                                    {file ? `📄 ${file.name}` : "📂 Upload Resume (PDF/DOCX)"}
                                </label>
                                <input
                                    id="resume-upload"
                                    type="file"
                                    accept=".pdf,.docx"
                                    onChange={handleFileChange}
                                    className="hidden-input"
                                />
                            </div>

                            <textarea
                                className="jd-input"
                                placeholder="Paste Job Description here..."
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                rows={5}
                            />

                            <button
                                className="analyze-btn"
                                onClick={handleAnalyze}
                                disabled={loading}
                            >
                                {loading ? "Analyzing..." : "Analyze Resume"}
                            </button>

                            {error && <p className="error-msg">{error}</p>}
                        </section>
                    )}

                    {currentView !== "progress" && result && (
                        <div style={{ textAlign: 'center', marginTop: '20px', marginBottom: '40px' }}>
                            <h2 style={{
                                marginBottom: '20px',
                                fontSize: '2.5rem',
                                fontWeight: '800',
                                background: 'linear-gradient(135deg, #a5b4fc 0%, #c4b5fd 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                filter: 'drop-shadow(0 2px 10px rgba(99, 102, 241, 0.3))',
                                letterSpacing: '-0.02em'
                            }}>AI Resume Analyzer</h2>
                            <button className="btn-glass-action danger" onClick={() => { setResult(null); setCurrentView("dashboard"); }}>
                                🔄 Start New Analysis
                            </button>
                        </div>
                    )}

                    {loading && (
                        <div className="loader-container">
                            <div className="spinner"></div>
                            <p>Extracting skills & identifying gaps...</p>
                        </div>
                    )}

                    {result && currentView === "dashboard" && (
                        <ResultsDashboard
                            data={result}
                            onViewRoadmap={() => setCurrentView("roadmap")}
                            onViewJobs={() => setCurrentView("jobs")}
                        />
                    )}

                    {result && currentView === "roadmap" && (
                        <RoadmapView
                            roadmap={result.learning_roadmap}
                            onBack={() => setCurrentView("dashboard")}
                        />
                    )}

                    {result && currentView === "jobs" && (
                        <JobsView
                            jobs={result.recommended_jobs}
                            onBack={() => setCurrentView("dashboard")}
                        />
                    )}

                    <footer className="app-footer">
                        <p>&copy; 2026 SK GROUPS Of Developers. All rights reserved.</p>
                    </footer>
                </div>
            )}
        </div>
    )
}

export default App
