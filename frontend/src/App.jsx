
import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

const navigation = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Evaluate', icon: '◎' },
  { name: 'History', icon: '◷' },
  { name: 'Compare Models', icon: '⇄' },
  { name: 'Analytics', icon: '▥' },
  { name: 'Reports', icon: '▤' },
]

function getEvaluationDate(item) {
  const value =
    item.created_at ||
    item.created_on ||
    item.timestamp ||
    item.createdAt ||
    null

  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getEvaluationDateKey(item) {
  const date = getEvaluationDate(item)
  if (!date) return null

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(value) {
  const date = getEvaluationDate(value)
  return date ? date.toLocaleString() : '—'
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  // Dashboard state
  const [stats, setStats] = useState({
    total: '—',
    completed: '—',
    average: '—',
    models: '—',
  })
  const [dashboardEvaluations, setDashboardEvaluations] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [refreshStats, setRefreshStats] = useState(0)

  // Evaluation form state
  const [domain, setDomain] = useState('General Knowledge')
  const [modelName, setModelName] = useState('Gemini')
  const [question, setQuestion] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [evaluationMessage, setEvaluationMessage] = useState('')
  const [evaluationError, setEvaluationError] = useState('')

  // History state
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [historyPage, setHistoryPage] = useState(1)
  const [historyTotalPages, setHistoryTotalPages] = useState(1)
  const [selectedEvaluation, setSelectedEvaluation] = useState(null)

  // Model comparison state
  const [comparisonIds, setComparisonIds] = useState('14, 15')
  const [comparison, setComparison] = useState(null)
  const [comparisonLoading, setComparisonLoading] = useState(false)
  const [comparisonError, setComparisonError] = useState('')

  // Analytics state
  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')

  // Reports state
  const [reportData, setReportData] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState('')
  const [reportStatus, setReportStatus] = useState('all')
  const [reportModel, setReportModel] = useState('all')
  const [reportStartDate, setReportStartDate] = useState('')
  const [reportEndDate, setReportEndDate] = useState('')

  // Load dashboard statistics and activity records
  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true)
        setApiError('')

        const response = await fetch(
          `${API_URL}/evaluations/?page=1&page_size=100`
        )

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`)
        }

        const data = await response.json()
        const evaluations = data.evaluations || []

        setDashboardEvaluations(evaluations)

        const completed = evaluations.filter(
          item => item.status === 'completed'
        )

        const scores = completed
          .map(item => item.overall_score)
          .filter(score => score !== null && score !== undefined)
          .map(Number)
          .filter(Number.isFinite)

        const average = scores.length
          ? scores.reduce((sum, score) => sum + score, 0) / scores.length
          : 0

        const models = new Set(
          evaluations.map(item => item.model_name).filter(Boolean)
        )

        setStats({
          total: data.total ?? evaluations.length,
          completed: completed.length,
          average: scores.length ? average.toFixed(1) : '0.0',
          models: models.size,
        })
      } catch (error) {
        console.error('Dashboard API error:', error)
        setApiError(error.message || 'Unable to connect to backend')
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [refreshStats])

  // Load evaluation history
  useEffect(() => {
    if (activePage !== 'History') return

    async function loadHistory() {
      try {
        setHistoryLoading(true)
        setHistoryError('')

        const response = await fetch(
          `${API_URL}/evaluations/?page=${historyPage}&page_size=10`
        )

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`)
        }

        const data = await response.json()

        setHistory(data.evaluations || [])
        setHistoryTotalPages(data.total_pages || 1)
      } catch (error) {
        console.error('History API error:', error)
        setHistoryError(error.message || 'Unable to load history')
      } finally {
        setHistoryLoading(false)
      }
    }

    loadHistory()
  }, [activePage, historyPage, refreshStats])

  // Load analytics data
  useEffect(() => {
    if (activePage !== 'Analytics') return

    async function loadAnalytics() {
      try {
        setAnalyticsLoading(true)
        setAnalyticsError('')

        const response = await fetch(
          `${API_URL}/evaluations/?page=1&page_size=100`
        )

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`)
        }

        const data = await response.json()
        const evaluations = data.evaluations || []

        const completed = evaluations.filter(
          item => item.status === 'completed'
        )

        const scores = completed
          .map(item => item.overall_score)
          .filter(score => score !== null && score !== undefined && score !== '')
          .map(Number)
          .filter(Number.isFinite)

        const average = scores.length
          ? scores.reduce((sum, score) => sum + score, 0) / scores.length
          : 0

        const statuses = {
          completed: evaluations.filter(item => item.status === 'completed').length,
          pending: evaluations.filter(item => item.status === 'pending').length,
          failed: evaluations.filter(item => item.status === 'failed').length,
        }

        const modelGroups = {}

        completed.forEach(item => {
          const model = item.model_name || 'Unknown'

          if (
            item.overall_score === null ||
            item.overall_score === undefined ||
            item.overall_score === ''
          ) return

          const score = Number(item.overall_score)
          if (!Number.isFinite(score)) return

          if (!modelGroups[model]) {
            modelGroups[model] = { name: model, total: 0, score: 0 }
          }

          modelGroups[model].total += 1
          modelGroups[model].score += score
        })

        const modelPerformance = Object.values(modelGroups)
          .map(model => ({
            ...model,
            average: model.score / model.total,
          }))
          .sort((a, b) => b.average - a.average)

        const domainGroups = {}

        evaluations.forEach(item => {
          const name = item.domain || 'Unknown'
          domainGroups[name] = (domainGroups[name] || 0) + 1
        })

        const domainPerformance = Object.entries(domainGroups)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)

        const scoreDistribution = [
          { label: '90–100', count: 0 },
          { label: '70–89', count: 0 },
          { label: '50–69', count: 0 },
          { label: 'Below 50', count: 0 },
        ]

        scores.forEach(score => {
          if (score >= 90 && score <= 100) scoreDistribution[0].count++
          else if (score >= 70 && score < 90) scoreDistribution[1].count++
          else if (score >= 50 && score < 70) scoreDistribution[2].count++
          else if (score >= 0 && score < 50) scoreDistribution[3].count++
        })

        setAnalytics({
          total: data.total ?? evaluations.length,
          completed: statuses.completed,
          failed: statuses.failed,
          pending: statuses.pending,
          average,
          models: modelPerformance,
          domains: domainPerformance,
          statuses,
          scoreDistribution,
          recent: evaluations.slice(0, 5),
          recordsAnalyzed: evaluations.length,
        })
      } catch (error) {
        console.error('Analytics API error:', error)
        setAnalyticsError(error.message || 'Unable to load analytics')
      } finally {
        setAnalyticsLoading(false)
      }
    }

    loadAnalytics()
  }, [activePage, refreshStats])

  // Load reports data
  useEffect(() => {
    if (activePage !== 'Reports') return

    async function loadReports() {
      try {
        setReportsLoading(true)
        setReportsError('')

        const response = await fetch(
          `${API_URL}/evaluations/?page=1&page_size=100`
        )

        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`)
        }

        const data = await response.json()
        setReportData(data.evaluations || [])
      } catch (error) {
        console.error('Reports API error:', error)
        setReportsError(error.message || 'Unable to load reports')
      } finally {
        setReportsLoading(false)
      }
    }

    loadReports()
  }, [activePage, refreshStats])

  // Submit evaluation
  async function handleEvaluationSubmit(event) {
    event.preventDefault()

    setSubmitting(true)
    setEvaluationMessage('')
    setEvaluationError('')

    try {
      const response = await fetch(`${API_URL}/evaluations/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          accept: '*/*',
        },
        body: JSON.stringify({
          domain,
          model_name: modelName,
          question,
          response: aiResponse,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Evaluation submission failed')
      }

      setEvaluationMessage(
        `Evaluation #${data.evaluation_id} submitted successfully. Status: ${data.status}`
      )

      setQuestion('')
      setAiResponse('')
      setRefreshStats(value => value + 1)
    } catch (error) {
      setEvaluationError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  // Compare evaluations
  async function handleCompare() {
    setComparison(null)
    setComparisonError('')

    const ids = comparisonIds
      .split(',')
      .map(id => id.trim())
      .filter(Boolean)

    const numericIds = ids.map(Number)

    if (
      numericIds.length < 2 ||
      numericIds.some(id => !Number.isInteger(id) || id <= 0)
    ) {
      setComparisonError(
        'Enter at least two valid evaluation IDs, separated by commas.'
      )
      return
    }

    if (new Set(numericIds).size !== numericIds.length) {
      setComparisonError('Please enter unique evaluation IDs.')
      return
    }

    try {
      setComparisonLoading(true)

      const params = new URLSearchParams()
      numericIds.forEach(id => params.append('evaluation_ids', id))

      const response = await fetch(
        `${API_URL}/evaluations/compare?${params.toString()}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Comparison failed. Check the evaluation IDs.'
        )
      }

      setComparison(data)
    } catch (error) {
      console.error('Comparison error:', error)
      setComparisonError(error.message || 'Unable to compare evaluations.')
    } finally {
      setComparisonLoading(false)
    }
  }

  function openHistory() {
    setHistoryPage(1)
    setSelectedEvaluation(null)
    setActivePage('History')
  }

  // Filter report records
  const filteredReports = reportData.filter(item => {
    if (reportStatus !== 'all' && item.status !== reportStatus) {
      return false
    }

    if (reportModel !== 'all' && item.model_name !== reportModel) {
      return false
    }

    if (reportStartDate || reportEndDate) {
      const dateKey = getEvaluationDateKey(item)

      if (!dateKey) return false

      if (reportStartDate && dateKey < reportStartDate) {
        return false
      }

      if (reportEndDate && dateKey > reportEndDate) {
        return false
      }
    }

    return true
  })

  const reportCompleted = filteredReports.filter(
    item => item.status === 'completed'
  )

  const reportScores = reportCompleted
    .map(item => Number(item.overall_score))
    .filter(score => Number.isFinite(score))

  const reportAverage = reportScores.length
    ? reportScores.reduce((sum, score) => sum + score, 0) / reportScores.length
    : 0

  const reportModels = [...new Set(
    reportData.map(item => item.model_name).filter(Boolean)
  )]

  const reportModelPerformance = {}

  reportCompleted.forEach(item => {
    const name = item.model_name || 'Unknown'
    const score = Number(item.overall_score)

    if (!Number.isFinite(score)) return

    if (!reportModelPerformance[name]) {
      reportModelPerformance[name] = { name, count: 0, total: 0 }
    }

    reportModelPerformance[name].count++
    reportModelPerformance[name].total += score
  })

  const reportModelRows = Object.values(reportModelPerformance)
    .map(model => ({
      ...model,
      average: model.total / model.count,
    }))
    .sort((a, b) => b.average - a.average)

  // CSV export
  function exportCSV() {
    const headers = [
      'Evaluation ID',
      'Domain',
      'Model',
      'Question',
      'Status',
      'Overall Score',
      'Date',
    ]

    const rows = filteredReports.map(item => [
      item.evaluation_id,
      item.domain,
      item.model_name,
      item.question,
      item.status,
      item.overall_score ?? '',
      getEvaluationDate(item)?.toISOString() || '',
    ])

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(',')),
    ].join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'evalai-report.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  function resetReportFilters() {
    setReportStatus('all')
    setReportModel('all')
    setReportStartDate('')
    setReportEndDate('')
  }

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">E</div>
          <span>
            Eval<span className="brand-highlight">AI</span>
          </span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(item => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => {
                setActivePage(item.name)
                setSelectedEvaluation(null)
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="status-dot"></div>
          <span>Evaluation engine</span>
          <span className="online-label">Online</span>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <strong>{activePage}</strong>
          </div>

          <div className="profile">
            <div className="profile-avatar">A</div>
            <span>Admin</span>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-section">
            <div>
              <p className="eyebrow">AI QUALITY INTELLIGENCE</p>
              <h1>{activePage}</h1>
              <p className="subtitle">
                Evaluate, measure and improve the quality of AI responses.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setActivePage('Evaluate')}
            >
              + New Evaluation
            </button>
          </div>

          {/* Dashboard */}
          {activePage === 'Dashboard' && (
            <>
              {apiError && (
                <div className="panel" style={{ marginBottom: '20px' }}>
                  <p style={{ color: '#ff8585', fontSize: '12px' }}>
                    Backend connection error: {apiError}
                  </p>
                </div>
              )}

              <section className="metrics-grid">
                <MetricCard
                  title="Total Evaluations"
                  value={loading ? '...' : stats.total}
                  detail="Evaluation records"
                  icon="◷"
                />
                <MetricCard
                  title="Completed"
                  value={loading ? '...' : stats.completed}
                  detail="Successfully evaluated"
                  icon="✓"
                />
                <MetricCard
                  title="Average Score"
                  value={loading ? '...' : stats.average}
                  detail="Overall quality score"
                  icon="◎"
                />
                <MetricCard
                  title="Models Evaluated"
                  value={loading ? '...' : stats.models}
                  detail="Distinct models tested"
                  icon="◇"
                />
              </section>

              <section className="dashboard-grid">
                <div className="panel dashboard-overview">
                  <div className="panel-heading">
                    <div>
                      <h2>Evaluation Overview</h2>
                      <p>Your evaluation activity</p>
                    </div>
                    <span className="panel-icon">▥</span>
                  </div>

                  {(() => {
                    const today = new Date()
                    today.setHours(0, 0, 0, 0)

                    const activity = Array.from({ length: 7 }, (_, index) => {
                      const date = new Date(today)
                      date.setDate(today.getDate() - (6 - index))

                      const key = [
                        date.getFullYear(),
                        String(date.getMonth() + 1).padStart(2, '0'),
                        String(date.getDate()).padStart(2, '0'),
                      ].join('-')

                      const count = dashboardEvaluations.filter(item =>
                        getEvaluationDateKey(item) === key
                      ).length

                      return {
                        key,
                        label: date.toLocaleDateString('en', {
                          weekday: 'short',
                        }),
                        count,
                      }
                    })

                    const maxCount = Math.max(
                      ...activity.map(item => item.count),
                      1
                    )

                    const totalActivity = activity.reduce(
                      (sum, item) => sum + item.count,
                      0
                    )

                    return (
                      <>
                        <div className="overview-summary">
                          <div>
                            <h3>{totalActivity}</h3>
                            <span>Evaluations this week</span>
                          </div>

                          <div className="overview-total">
                            <span>All records</span>
                            <strong>{stats.total}</strong>
                          </div>
                        </div>

                        <div className="activity-chart">
                          {activity.map(item => (
                            <div className="activity-column" key={item.key}>
                              <span className="activity-count">
                                {item.count > 0 ? item.count : ''}
                              </span>

                              <div className="activity-bar-container">
                                <div
                                  className="activity-bar"
                                  style={{
                                    height: `${Math.max(
                                      item.count > 0
                                        ? 8
                                        : 2,
                                      (item.count / maxCount) * 100
                                    )}%`,
                                    opacity: item.count > 0 ? 1 : 0.25,
                                  }}
                                />
                              </div>

                              <span className="activity-day">
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="overview-footer">
                          <span>
                            <span className="activity-legend-dot" />
                            Evaluation activity
                          </span>
                          <span>Last 7 days</span>
                        </div>
                      </>
                    )
                  })()}
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Quick Actions</h2>
                      <p>Get started with EvalAI.</p>
                    </div>
                  </div>

                  <button
                    className="action-item"
                    onClick={() => setActivePage('Evaluate')}
                  >
                    <span className="action-icon purple">◎</span>
                    <span>
                      <strong>Run Evaluation</strong>
                      <small>Evaluate an AI response</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button className="action-item" onClick={openHistory}>
                    <span className="action-icon blue">◷</span>
                    <span>
                      <strong>View History</strong>
                      <small>Explore previous evaluations</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button
                    className="action-item"
                    onClick={() => setActivePage('Compare Models')}
                  >
                    <span className="action-icon green">⇄</span>
                    <span>
                      <strong>Compare Models</strong>
                      <small>Compare evaluation results</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>
                </div>
              </section>
            </>
          )}

          {/* Evaluate page */}
          {activePage === 'Evaluate' && (
            <section
              className="panel"
              style={{
                maxWidth: '850px',
                padding: '30px',
                margin: '0 auto',
              }}
            >
              <div className="panel-heading">
                <div>
                  <h2>New Evaluation</h2>
                  <p>Submit an AI response for quality evaluation.</p>
                </div>
                <span className="panel-icon">✦</span>
              </div>

              <form
                onSubmit={handleEvaluationSubmit}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                  marginTop: '25px',
                }}
              >
                <div style={fieldStyle}>
                  <label style={labelStyle}>Evaluation Domain</label>
                  <input
                    type="text"
                    value={domain}
                    onChange={event => setDomain(event.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>

                <div style={fieldStyle}>
                  <label style={labelStyle}>AI Model</label>
                  <input
                    type="text"
                    value={modelName}
                    onChange={event => setModelName(event.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>

                <div style={fieldStyle}>
                  <label style={labelStyle}>Question / Prompt</label>
                  <textarea
                    value={question}
                    onChange={event => setQuestion(event.target.value)}
                    placeholder="Enter the question or prompt given to the AI model..."
                    required
                    rows={4}
                    style={textareaStyle}
                  />
                </div>

                <div style={fieldStyle}>
                  <label style={labelStyle}>AI Response</label>
                  <textarea
                    value={aiResponse}
                    onChange={event => setAiResponse(event.target.value)}
                    placeholder="Paste the AI-generated response here..."
                    required
                    rows={7}
                    style={textareaStyle}
                  />
                </div>

                {evaluationMessage && (
                  <div style={successStyle}>{evaluationMessage}</div>
                )}

                {evaluationError && (
                  <div style={errorStyle}>{evaluationError}</div>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Evaluation →'}
                </button>
              </form>
            </section>
          )}

          {/* History page */}
          {activePage === 'History' && (
            <section className="panel" style={{ padding: '25px' }}>
              <div className="panel-heading">
                <div>
                  <h2>Evaluation History</h2>
                  <p>Browse your previous AI evaluations.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setRefreshStats(value => value + 1)}
                >
                  ↻ Refresh
                </button>
              </div>

              {historyError && <div style={errorStyle}>{historyError}</div>}

              {historyLoading ? (
                <div style={emptyStyle}>Loading evaluation history...</div>
              ) : history.length === 0 ? (
                <div style={emptyStyle}>No evaluations found.</div>
              ) : (
                <div style={{ overflowX: 'auto', marginTop: '25px' }}>
                  <table style={tableStyle}>
                    <thead>
                      <tr>
                        <th style={thStyle}>ID</th>
                        <th style={thStyle}>Domain</th>
                        <th style={thStyle}>Model</th>
                        <th style={thStyle}>Question</th>
                        <th style={thStyle}>Status</th>
                        <th style={thStyle}>Score</th>
                        <th style={thStyle}>Details</th>
                      </tr>
                    </thead>

                    <tbody>
                      {history.map(item => (
                        <tr key={item.evaluation_id}>
                          <td style={tdStyle}>#{item.evaluation_id}</td>
                          <td style={tdStyle}>{item.domain}</td>
                          <td style={tdStyle}>{item.model_name}</td>
                          <td style={{ ...tdStyle, maxWidth: '220px' }}>
                            <span style={truncateStyle}>{item.question}</span>
                          </td>
                          <td style={tdStyle}>
                            <span style={getStatusStyle(item.status)}>
                              {item.status}
                            </span>
                          </td>
                          <td style={tdStyle}>
                            {item.overall_score !== null &&
                            item.overall_score !== undefined
                              ? Number(item.overall_score).toFixed(2)
                              : '—'}
                          </td>
                          <td style={tdStyle}>
                            <button
                              onClick={() =>
                                setSelectedEvaluation(
                                  selectedEvaluation?.evaluation_id ===
                                  item.evaluation_id
                                    ? null
                                    : item
                                )
                              }
                              style={detailsButtonStyle}
                            >
                              {selectedEvaluation?.evaluation_id ===
                              item.evaluation_id
                                ? 'Close'
                                : 'View'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedEvaluation && (
                <div style={detailPanelStyle}>
                  <div className="panel-heading">
                    <div>
                      <h2>
                        Evaluation #{selectedEvaluation.evaluation_id}
                      </h2>
                      <p>Evaluation details</p>
                    </div>

                    <button
                      onClick={() => setSelectedEvaluation(null)}
                      style={detailsButtonStyle}
                    >
                      Close ×
                    </button>
                  </div>

                  <div style={detailContentStyle}>
                    <DetailItem label="Domain" value={selectedEvaluation.domain} />
                    <DetailItem label="Model" value={selectedEvaluation.model_name} />
                    <DetailItem label="Status" value={selectedEvaluation.status} />
                    <DetailItem
                      label="Overall Score"
                      value={
                        selectedEvaluation.overall_score !== null &&
                        selectedEvaluation.overall_score !== undefined
                          ? `${selectedEvaluation.overall_score}/100`
                          : 'Not available'
                      }
                    />
                  </div>

                  <div style={fieldStyle}>
                    <label style={labelStyle}>Question / Prompt</label>
                    <div style={contentBoxStyle}>
                      {selectedEvaluation.question}
                    </div>
                  </div>

                  <div style={{ ...fieldStyle, marginTop: '18px' }}>
                    <label style={labelStyle}>AI Response</label>
                    <div style={contentBoxStyle}>
                      {selectedEvaluation.response}
                    </div>
                  </div>
                </div>
              )}

              {!historyLoading && history.length > 0 && (
                <div style={paginationStyle}>
                  <span style={{ color: '#9995ad', fontSize: '13px' }}>
                    Page {historyPage} of {historyTotalPages}
                  </span>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      style={paginationButtonStyle}
                      disabled={historyPage <= 1}
                      onClick={() => {
                        setHistoryPage(page => page - 1)
                        setSelectedEvaluation(null)
                      }}
                    >
                      ← Previous
                    </button>

                    <button
                      style={paginationButtonStyle}
                      disabled={historyPage >= historyTotalPages}
                      onClick={() => {
                        setHistoryPage(page => page + 1)
                        setSelectedEvaluation(null)
                      }}
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Compare Models page */}
          {activePage === 'Compare Models' && (
            <section className="panel" style={{ padding: '28px' }}>
              <div className="panel-heading">
                <div>
                  <h2>Compare AI Evaluations</h2>
                  <p>
                    Compare the quality scores of multiple completed evaluations.
                  </p>
                </div>
                <span className="panel-icon">⇄</span>
              </div>

              <div style={{ marginTop: '28px' }}>
                <div style={fieldStyle}>
                  <label style={labelStyle}>Evaluation IDs</label>

                  <input
                    type="text"
                    value={comparisonIds}
                    onChange={event => setComparisonIds(event.target.value)}
                    placeholder="Example: 14, 15"
                    style={inputStyle}
                  />

                  <span style={{ color: '#9995ad', fontSize: '12px' }}>
                    Enter at least two completed evaluation IDs, separated by commas.
                  </span>
                </div>

                <button
                  className="primary-button"
                  onClick={handleCompare}
                  disabled={comparisonLoading}
                  style={{ marginTop: '20px' }}
                >
                  {comparisonLoading ? 'Comparing...' : 'Compare Evaluations →'}
                </button>
              </div>

              {comparisonError && (
                <div style={{ ...errorStyle, marginTop: '22px' }}>
                  {comparisonError}
                </div>
              )}

              {comparison && (
                <div style={{ marginTop: '30px' }}>
                  <div style={comparisonSummaryStyle}>
                    <p style={comparisonEyebrowStyle}>COMPARISON RESULTS</p>

                    <h2 style={{
                      color: '#ffffff',
                      fontSize: '23px',
                      margin: '10px 0',
                    }}>
                      {comparison.winner}
                    </h2>

                    <p style={{
                      color: '#bcb8ce',
                      fontSize: '13px',
                      margin: 0,
                    }}>
                      Highest-ranked model
                    </p>

                    <div style={{
                      display: 'flex',
                      gap: '30px',
                      flexWrap: 'wrap',
                      marginTop: '22px',
                    }}>
                      <div>
                        <span style={comparisonLabelStyle}>
                          Evaluations compared
                        </span>
                        <h3 style={comparisonValueStyle}>
                          {comparison.models_compared}
                        </h3>
                      </div>

                      <div>
                        <span style={comparisonLabelStyle}>Domain</span>
                        <h3 style={comparisonValueStyle}>
                          {comparison.domain}
                        </h3>
                      </div>
                    </div>

                    <div style={{
                      marginTop: '20px',
                      color: '#bcb8ce',
                      fontSize: '13px',
                    }}>
                      <strong style={{ color: '#ffffff' }}>Question:</strong>{' '}
                      {comparison.question}
                    </div>
                  </div>

                  <h3 style={{
                    color: '#ffffff',
                    fontSize: '17px',
                    margin: '30px 0 18px',
                  }}>
                    Evaluation Score Comparison
                  </h3>

                  <div style={comparisonGridStyle}>
                    {comparison.comparisons.map(item => (
                      <div
                        key={item.evaluation_id}
                        style={comparisonCardStyle}
                      >
                        <div className="panel-heading">
                          <div>
                            <h2 style={{ color: '#ffffff', fontSize: '16px' }}>
                              {item.model_name}
                            </h2>
                            <p>Evaluation #{item.evaluation_id}</p>
                          </div>

                          <span style={rankStyle(item.rank)}>
                            Rank #{item.rank}
                          </span>
                        </div>

                        <div style={{
                          textAlign: 'center',
                          padding: '25px 0',
                        }}>
                          <h1 style={{
                            color: item.rank === 1 ? '#a78bfa' : '#d8d5e5',
                            fontSize: '42px',
                            margin: 0,
                          }}>
                            {Number(item.overall_score).toFixed(1)}
                          </h1>

                          <span style={{
                            color: '#9995ad',
                            fontSize: '12px',
                          }}>
                            Overall Score / 100
                          </span>
                        </div>

                        <div style={scoreListStyle}>
                          <ScoreRow label="Accuracy" score={item.accuracy} />
                          <ScoreRow label="Relevance" score={item.relevance} />
                          <ScoreRow label="Completeness" score={item.completeness} />
                          <ScoreRow label="Clarity" score={item.clarity} />
                        </div>

                        <div style={{
                          marginTop: '22px',
                          padding: '15px',
                          background: '#0d0e16',
                          borderRadius: '9px',
                          border: '1px solid #303044',
                        }}>
                          <p style={{
                            color: '#b69aff',
                            fontSize: '12px',
                            fontWeight: '600',
                            margin: '0 0 9px',
                          }}>
                            EVALUATOR FEEDBACK
                          </p>

                          <p style={{
                            color: '#d8d5e5',
                            fontSize: '13px',
                            lineHeight: '1.7',
                            margin: 0,
                          }}>
                            {item.feedback || 'No feedback available.'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p style={{
                    color: '#9995ad',
                    fontSize: '12px',
                    marginTop: '18px',
                    lineHeight: '1.6',
                  }}>
                    Note: The ranking is based on the overall evaluation score.
                    A comparison of evaluation records does not necessarily mean
                    the records represent different AI models.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Analytics page */}
          {activePage === 'Analytics' && (
            <section>
              {analyticsError && (
                <div className="panel" style={{ marginBottom: '20px' }}>
                  <p style={{ color: '#ff8585', fontSize: '13px' }}>
                    Analytics error: {analyticsError}
                  </p>
                </div>
              )}

              {analyticsLoading ? (
                <div className="panel" style={emptyStyle}>
                  Loading analytics...
                </div>
              ) : analytics ? (
                <>
                  <section className="metrics-grid">
                    <MetricCard
                      title="Total Evaluations"
                      value={analytics.total}
                      detail="Total evaluation records"
                      icon="◷"
                    />
                    <MetricCard
                      title="Completed"
                      value={analytics.completed}
                      detail="Successfully evaluated"
                      icon="✓"
                    />
                    <MetricCard
                      title="Average Score"
                      value={analytics.average.toFixed(1)}
                      detail="Overall quality score"
                      icon="◎"
                    />
                    <MetricCard
                      title="Failed Evaluations"
                      value={analytics.failed}
                      detail="Unsuccessful evaluations"
                      icon="!"
                    />
                  </section>

                  <section className="dashboard-grid" style={{ marginTop: '22px' }}>
                    <div className="panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Evaluation Status</h2>
                          <p>Distribution of evaluation results</p>
                        </div>
                        <span className="panel-icon">◉</span>
                      </div>

                      {Object.entries(analytics.statuses).map(([status, count]) => {
                        const percentage = analytics.recordsAnalyzed
                          ? (count / analytics.recordsAnalyzed) * 100
                          : 0

                        return (
                          <div key={status} style={{ marginTop: '24px' }}>
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              marginBottom: '9px',
                              color: '#d8d5e5',
                              fontSize: '13px',
                            }}>
                              <span style={{ textTransform: 'capitalize' }}>
                                {status}
                              </span>
                              <strong>
                                {count} ({percentage.toFixed(1)}%)
                              </strong>
                            </div>

                            <div style={{
                              height: '9px',
                              background: '#292638',
                              borderRadius: '10px',
                              overflow: 'hidden',
                            }}>
                              <div style={{
                                width: `${percentage}%`,
                                height: '100%',
                                background:
                                  status === 'completed'
                                    ? '#53c98b'
                                    : status === 'failed'
                                      ? '#ef7777'
                                      : '#e5bd64',
                                borderRadius: '10px',
                              }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <div className="panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Score Distribution</h2>
                          <p>Completed evaluations by score range</p>
                        </div>
                        <span className="panel-icon">▥</span>
                      </div>

                      {analytics.scoreDistribution.map(item => {
                        const maxCount = Math.max(
                          ...analytics.scoreDistribution.map(score => score.count),
                          1
                        )

                        return (
                          <div key={item.label} style={{ marginTop: '20px' }}>
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              color: '#d8d5e5',
                              fontSize: '13px',
                              marginBottom: '8px',
                            }}>
                              <span>{item.label}</span>
                              <strong>{item.count}</strong>
                            </div>

                            <div style={{
                              height: '8px',
                              background: '#292638',
                              borderRadius: '10px',
                              overflow: 'hidden',
                            }}>
                              <div style={{
                                width: `${(item.count / maxCount) * 100}%`,
                                height: '100%',
                                background: '#9875f5',
                                borderRadius: '10px',
                              }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>

                  <div className="panel" style={{ marginTop: '22px', padding: '25px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Model Performance</h2>
                        <p>Average quality score by AI model</p>
                      </div>
                      <span className="panel-icon">◇</span>
                    </div>

                    {analytics.models.length === 0 ? (
                      <div style={emptyStyle}>
                        No completed model scores available.
                      </div>
                    ) : (
                      analytics.models.map((model, index) => (
                        <div key={model.name} style={{ marginTop: '25px' }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                            marginBottom: '9px',
                          }}>
                            <div>
                              <strong style={{
                                color: '#ffffff',
                                fontSize: '14px',
                              }}>
                                {model.name}
                              </strong>
                              <span style={{
                                color: '#9995ad',
                                fontSize: '12px',
                                marginLeft: '10px',
                              }}>
                                {model.total} evaluations
                              </span>
                            </div>

                            <strong style={{ color: '#b69aff' }}>
                              {model.average.toFixed(1)}/100
                            </strong>
                          </div>

                          <div style={{
                            height: '10px',
                            background: '#292638',
                            borderRadius: '10px',
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              width: `${Math.max(0, Math.min(100, model.average))}%`,
                              height: '100%',
                              background: index === 0 ? '#a78bfa' : '#6c5a9d',
                              borderRadius: '10px',
                            }} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="panel" style={{ marginTop: '22px', padding: '25px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Domain Breakdown</h2>
                        <p>Evaluations grouped by domain</p>
                      </div>
                      <span className="panel-icon">▦</span>
                    </div>

                    {analytics.domains.length === 0 ? (
                      <div style={emptyStyle}>No domain data available.</div>
                    ) : (
                      analytics.domains.map(domain => (
                        <div key={domain.name} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '17px 0',
                          borderBottom: '1px solid #252638',
                        }}>
                          <span style={{ color: '#e0deeb', fontSize: '13px' }}>
                            {domain.name}
                          </span>
                          <strong style={{ color: '#b69aff', fontSize: '13px' }}>
                            {domain.count} evaluations
                          </strong>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="panel" style={{ marginTop: '22px', padding: '25px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Recent Activity</h2>
                        <p>Latest evaluation records</p>
                      </div>
                      <button className="primary-button" onClick={openHistory}>
                        View History →
                      </button>
                    </div>

                    {analytics.recent.length === 0 ? (
                      <div style={emptyStyle}>No recent evaluations.</div>
                    ) : (
                      <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                        <table style={tableStyle}>
                          <thead>
                            <tr>
                              <th style={thStyle}>ID</th>
                              <th style={thStyle}>Model</th>
                              <th style={thStyle}>Domain</th>
                              <th style={thStyle}>Status</th>
                              <th style={thStyle}>Score</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.recent.map(item => (
                              <tr key={item.evaluation_id}>
                                <td style={tdStyle}>#{item.evaluation_id}</td>
                                <td style={tdStyle}>{item.model_name || '—'}</td>
                                <td style={tdStyle}>{item.domain || '—'}</td>
                                <td style={tdStyle}>
                                  <span style={getStatusStyle(item.status)}>
                                    {item.status}
                                  </span>
                                </td>
                                <td style={tdStyle}>
                                  {item.overall_score !== null &&
                                  item.overall_score !== undefined
                                    ? Number(item.overall_score).toFixed(2)
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <p style={{
                    color: '#77738d',
                    fontSize: '11px',
                    marginTop: '16px',
                    lineHeight: '1.6',
                  }}>
                    Analytics calculated from the latest 100 evaluation records.
                    Model averages include completed evaluations with available scores.
                  </p>
                </>
              ) : null}
            </section>
          )}

          {/* Reports page */}
          {activePage === 'Reports' && (
            <section>
              {reportsError && (
                <div className="panel" style={{ marginBottom: '20px' }}>
                  <p style={{ color: '#ff8585', fontSize: '13px' }}>
                    Reports error: {reportsError}
                  </p>
                </div>
              )}

              {reportsLoading ? (
                <div className="panel" style={emptyStyle}>
                  Loading reports...
                </div>
              ) : (
                <>
                  {/* Report actions */}
                  <div className="panel" style={{ padding: '22px', marginBottom: '22px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Evaluation Reports</h2>
                        <p>Review, filter and export evaluation performance.</p>
                      </div>
                      <span className="panel-icon">▤</span>
                    </div>

                    <div style={{
                      display: 'flex',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginTop: '22px',
                    }}>
                      <button
                        className="primary-button"
                        onClick={exportCSV}
                        disabled={filteredReports.length === 0}
                      >
                        ↓ Export CSV
                      </button>

                      <button
                        className="primary-button"
                        onClick={() => window.print()}
                      >
                        Print / Save PDF
                      </button>

                      <button
                        className="primary-button"
                        onClick={() => setRefreshStats(value => value + 1)}
                      >
                        ↻ Refresh
                      </button>
                    </div>
                  </div>

                  {/* Report filters */}
                  <div className="panel" style={{ padding: '22px', marginBottom: '22px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Report Filters</h2>
                        <p>Customize the records included in your report.</p>
                      </div>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '18px',
                      marginTop: '22px',
                    }}>
                      <div style={fieldStyle}>
                        <label style={labelStyle}>Start Date</label>
                        <input
                          type="date"
                          value={reportStartDate}
                          onChange={event => setReportStartDate(event.target.value)}
                          style={inputStyle}
                        />
                      </div>

                      <div style={fieldStyle}>
                        <label style={labelStyle}>End Date</label>
                        <input
                          type="date"
                          value={reportEndDate}
                          onChange={event => setReportEndDate(event.target.value)}
                          min={reportStartDate || undefined}
                          style={inputStyle}
                        />
                      </div>

                      <div style={fieldStyle}>
                        <label style={labelStyle}>Evaluation Status</label>
                        <select
                          value={reportStatus}
                          onChange={event => setReportStatus(event.target.value)}
                          style={inputStyle}
                        >
                          <option value="all">All statuses</option>
                          <option value="completed">Completed</option>
                          <option value="pending">Pending</option>
                          <option value="failed">Failed</option>
                        </select>
                      </div>

                      <div style={fieldStyle}>
                        <label style={labelStyle}>AI Model</label>
                        <select
                          value={reportModel}
                          onChange={event => setReportModel(event.target.value)}
                          style={inputStyle}
                        >
                          <option value="all">All models</option>
                          {reportModels.map(model => (
                            <option key={model} value={model}>
                              {model}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      marginTop: '20px',
                    }}>
                      <span style={{ color: '#9995ad', fontSize: '12px' }}>
                        Showing {filteredReports.length} of {reportData.length} loaded records
                      </span>

                      <button
                        style={detailsButtonStyle}
                        onClick={resetReportFilters}
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>

                  {/* Report summary */}
                  <section className="metrics-grid">
                    <MetricCard
                      title="Total Records"
                      value={filteredReports.length}
                      detail="Records matching filters"
                      icon="◷"
                    />

                    <MetricCard
                      title="Completed"
                      value={reportCompleted.length}
                      detail="Successful evaluations"
                      icon="✓"
                    />

                    <MetricCard
                      title="Average Score"
                      value={reportScores.length ? reportAverage.toFixed(1) : '—'}
                      detail="Completed evaluations with scores"
                      icon="◎"
                    />

                    <MetricCard
                      title="Models Included"
                      value={new Set(
                        filteredReports.map(item => item.model_name).filter(Boolean)
                      ).size}
                      detail="Distinct AI models"
                      icon="◇"
                    />
                  </section>

                  {/* Model report */}
                  <div className="panel" style={{ marginTop: '22px', padding: '25px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Model Performance Report</h2>
                        <p>Average score for each model in the filtered report.</p>
                      </div>
                      <span className="panel-icon">◇</span>
                    </div>

                    {reportModelRows.length === 0 ? (
                      <div style={emptyStyle}>
                        No completed model scores available for these filters.
                      </div>
                    ) : (
                      reportModelRows.map((model, index) => (
                        <div key={model.name} style={{ marginTop: '24px' }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '10px',
                            marginBottom: '9px',
                          }}>
                            <div>
                              <strong style={{ color: '#ffffff', fontSize: '14px' }}>
                                {model.name}
                              </strong>
                              <span style={{
                                color: '#9995ad',
                                fontSize: '12px',
                                marginLeft: '10px',
                              }}>
                                {model.count} evaluations
                              </span>
                            </div>

                            <strong style={{ color: '#b69aff' }}>
                              {model.average.toFixed(1)}/100
                            </strong>
                          </div>

                          <div style={{
                            height: '9px',
                            background: '#292638',
                            borderRadius: '10px',
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              width: `${Math.max(0, Math.min(100, model.average))}%`,
                              height: '100%',
                              background: index === 0 ? '#a78bfa' : '#6c5a9d',
                              borderRadius: '10px',
                            }} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Evaluation report table */}
                  <div className="panel" style={{ marginTop: '22px', padding: '25px' }}>
                    <div className="panel-heading">
                      <div>
                        <h2>Evaluation Records</h2>
                        <p>Detailed records included in this report.</p>
                      </div>
                    </div>

                    {filteredReports.length === 0 ? (
                      <div style={emptyStyle}>
                        No evaluation records match these filters.
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto', marginTop: '22px' }}>
                        <table style={tableStyle}>
                          <thead>
                            <tr>
                              <th style={thStyle}>ID</th>
                              <th style={thStyle}>Date</th>
                              <th style={thStyle}>Domain</th>
                              <th style={thStyle}>Model</th>
                              <th style={thStyle}>Status</th>
                              <th style={thStyle}>Score</th>
                            </tr>
                          </thead>

                          <tbody>
                            {filteredReports.map(item => (
                              <tr key={item.evaluation_id}>
                                <td style={tdStyle}>#{item.evaluation_id}</td>
                                <td style={tdStyle}>{formatDate(item)}</td>
                                <td style={tdStyle}>{item.domain || '—'}</td>
                                <td style={tdStyle}>{item.model_name || '—'}</td>
                                <td style={tdStyle}>
                                  <span style={getStatusStyle(item.status)}>
                                    {item.status}
                                  </span>
                                </td>
                                <td style={tdStyle}>
                                  {item.overall_score !== null &&
                                  item.overall_score !== undefined
                                    ? Number(item.overall_score).toFixed(2)
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <p style={{
                    color: '#77738d',
                    fontSize: '11px',
                    marginTop: '16px',
                    lineHeight: '1.6',
                  }}>
                    Reports are calculated from the latest 100 records returned by
                    the existing evaluations API. Date filtering uses the available
                    created_at, created_on, timestamp or createdAt field. If the API
                    does not return a date field, date filtering cannot exclude records.
                  </p>
                </>
              )}
            </section>
          )}

          <footer>
            <span>EvalAI</span> · Universal AI Quality Evaluation Platform
          </footer>
        </div>
      </main>
    </div>
  )
}

// Dashboard metric card
function MetricCard({ title, value, detail, icon }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{title}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
      <p>{detail}</p>
    </div>
  )
}

// Individual evaluation detail item
function DetailItem({ label, value }) {
  return (
    <div style={fieldStyle}>
      <label style={labelStyle}>{label}</label>
      <div style={{ color: '#ffffff', fontSize: '14px' }}>
        {value ?? '—'}
      </div>
    </div>
  )
}

// Individual score row
function ScoreRow({ label, score }) {
  const numericScore = Number(score) || 0

  return (
    <div style={{ marginBottom: '17px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '8px',
      }}>
        <span style={{ color: '#d8d5e5', fontSize: '13px' }}>
          {label}
        </span>

        <strong style={{ color: '#ffffff', fontSize: '13px' }}>
          {numericScore}/100
        </strong>
      </div>

      <div style={{
        height: '7px',
        background: '#292638',
        borderRadius: '10px',
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${Math.max(0, Math.min(100, numericScore))}%`,
          height: '100%',
          background: '#9875f5',
          borderRadius: '10px',
        }} />
      </div>
    </div>
  )
}

// Form styles
const fieldStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '9px',
}

const labelStyle = {
  color: '#d8d5e5',
  fontSize: '14px',
  fontWeight: '600',
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '14px',
  background: '#0d0e16',
  border: '1px solid #303044',
  borderRadius: '9px',
  color: '#ffffff',
  fontSize: '14px',
  outline: 'none',
}

const textareaStyle = {
  ...inputStyle,
  resize: 'vertical',
  fontFamily: 'inherit',
  lineHeight: '1.6',
}

const successStyle = {
  padding: '14px',
  background: '#123323',
  border: '1px solid #267448',
  borderRadius: '8px',
  color: '#8be6ae',
  fontSize: '13px',
}

const errorStyle = {
  padding: '14px',
  background: '#351919',
  border: '1px solid #783737',
  borderRadius: '8px',
  color: '#ff9999',
}

const emptyStyle = {
  padding: '50px 20px',
  textAlign: 'center',
  color: '#9995ad',
  fontSize: '14px',
}

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  minWidth: '850px',
  textAlign: 'left',
}

const thStyle = {
  padding: '15px 12px',
  color: '#9995ad',
  fontSize: '12px',
  fontWeight: '600',
  borderBottom: '1px solid #303044',
  whiteSpace: 'nowrap',
}

const tdStyle = {
  padding: '16px 12px',
  color: '#e0deeb',
  fontSize: '13px',
  borderBottom: '1px solid #252638',
  verticalAlign: 'middle',
}

const truncateStyle = {
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: '220px',
}

const detailsButtonStyle = {
  padding: '8px 13px',
  background: '#29203f',
  color: '#b69aff',
  border: '1px solid #59418c',
  borderRadius: '7px',
  cursor: 'pointer',
  fontSize: '12px',
}

const detailPanelStyle = {
  marginTop: '25px',
  padding: '22px',
  background: '#10111c',
  border: '1px solid #303044',
  borderRadius: '12px',
}

const detailContentStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: '20px',
  margin: '22px 0',
}

const contentBoxStyle = {
  padding: '15px',
  background: '#0d0e16',
  border: '1px solid #303044',
  borderRadius: '8px',
  color: '#d8d5e5',
  fontSize: '13px',
  lineHeight: '1.7',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
}

const paginationStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '15px',
  marginTop: '22px',
}

const paginationButtonStyle = {
  padding: '10px 14px',
  background: '#29203f',
  color: '#c4b1ff',
  border: '1px solid #59418c',
  borderRadius: '7px',
  cursor: 'pointer',
  fontSize: '12px',
}

// Comparison styles
const comparisonSummaryStyle = {
  padding: '25px',
  background: 'linear-gradient(135deg, #211a38, #151522)',
  border: '1px solid #59418c',
  borderRadius: '12px',
}

const comparisonEyebrowStyle = {
  color: '#b69aff',
  fontSize: '11px',
  fontWeight: '700',
  letterSpacing: '1.5px',
  margin: 0,
}

const comparisonLabelStyle = {
  color: '#9995ad',
  fontSize: '12px',
}

const comparisonValueStyle = {
  color: '#ffffff',
  fontSize: '18px',
  margin: '7px 0 0',
}

const comparisonGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
  gap: '20px',
}

const comparisonCardStyle = {
  padding: '22px',
  background: '#151621',
  border: '1px solid #303044',
  borderRadius: '12px',
  minWidth: 0,
}

const scoreListStyle = {
  marginTop: '10px',
  padding: '18px',
  background: '#10111c',
  borderRadius: '9px',
}

function rankStyle(rank) {
  return {
    padding: '7px 10px',
    borderRadius: '7px',
    fontSize: '11px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    background: rank === 1 ? '#30234e' : '#252638',
    color: rank === 1 ? '#c4a8ff' : '#c4c1d4',
  }
}

function getStatusStyle(status) {
  const colors = {
    completed: {
      background: '#123323',
      color: '#8be6ae',
    },
    pending: {
      background: '#332b16',
      color: '#f3d27b',
    },
    failed: {
      background: '#351919',
      color: '#ff9999',
    },
  }

  return {
    display: 'inline-block',
    padding: '6px 9px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '600',
    ...(colors[status] || {
      background: '#252638',
      color: '#c4c1d4',
    }),
  }
}

export default App

/* Dashboard Evaluation Overview */
.dashboard-overview {
  min-height: 300px;
}

.overview-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 28px;
}

.overview-summary h3 {
  color: #fff;
  font-size: 30px;
  margin: 0 0 6px;
}

.overview-summary span {
  color: #9995ad;
  font-size: 12px;
}

.overview-total {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.overview-total strong {
  color: #b69aff;
  font-size: 18px;
}

.activity-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: 14px;
  height: 150px;
  margin-top: 25px;
  padding: 0 10px;
  border-bottom: 1px solid #303044;
}

.activity-column {
  display: flex;
  flex: 1;
  height: 100%;
  min-width: 0;
  align-items: center;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
}

.activity-count {
  color: #d8d5e5;
  font-size: 11px;
  min-height: 14px;
}

.activity-bar-container {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  height: 105px;
}

.activity-bar {
  width: min(35px, 75%);
  min-height: 2px;
  background: linear-gradient(180deg, #b69aff, #7451c9);
  border-radius: 6px 6px 2px 2px;
  transition: height 0.3s ease;
}

.activity-day {
  color: #9995ad;
  font-size: 11px;
  padding-bottom: 10px;
}

.overview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 17px;
  color: #9995ad;
  font-size: 11px;
}

.overview-footer > span:first-child {
  display: flex;
  align-items: center;
  gap: 7px;
}

.activity-legend-dot {
  width: 8px;
  height: 8px;
  background: #a78bfa;
  border-radius: 50%;
}