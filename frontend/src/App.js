import React, { useState, useEffect } from 'react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

function App() {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/stats`);
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleQuery = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: query,
          max_results: 5
        })
      });

      const data = await res.json();
      setResponse(data);
      fetchStats();
    } catch (error) {
      console.error('Query failed:', error);
      setResponse({ error: 'Failed to process query' });
    }
    setLoading(false);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      alert(data.message);
      fetchStats();
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed');
    }
  };

  const sampleQueries = [
    "What are recent advances in transformer architectures for NLP?",
    "Latest developments in federated learning privacy?",
    "Current research on computer vision object detection?",
    "Explain recent breakthroughs in large language models",
    "What are the newest techniques in reinforcement learning?"
  ];

  return (
    <div className="App">
      <header className="App-header">
        <h1>🧠 IEEE/ArXiv Research Assistant</h1>
        <p>Powered by <strong>Google Gemini AI</strong> • Live paper updates from ArXiv & IEEE</p>
      </header>

      <main className="App-main">
        {/* AI Provider Info */}
        {stats && (
          <div className="ai-provider-info">
            <h3>🤖 AI Configuration</h3>
            <div className="provider-details">
              <span className="provider-badge">Provider: {stats.ai_provider}</span>
              <span className="model-badge">LLM: {stats.llm_model}</span>
              <span className="embedding-badge">Embeddings: {stats.embedding_model}</span>
              <span className={`api-badge ${stats.api_key_configured ? 'configured' : 'demo'}`}>
                {stats.api_key_configured ? '✅ API Key Configured' : '⚠️ Demo Mode'}
              </span>
            </div>
          </div>
        )}

        {/* Stats Dashboard */}
        {stats && (
          <div className="stats-panel">
            <h3>📊 System Statistics</h3>
            <div className="stats-grid">
              <div>Total Queries: <strong>{stats.total_queries}</strong></div>
              <div>Documents: <strong>{stats.documents_processed}</strong></div>
              <div>Active Sources: <strong>{stats.sources_active}</strong></div>
              <div>Status: <strong className="status-healthy">{stats.system_status}</strong></div>
            </div>
            <div className="last-update">
              Last updated: {new Date(stats.last_update).toLocaleString()}
            </div>
          </div>
        )}

        {/* Sample Queries */}
        <div className="sample-queries">
          <h3>💡 Try These Research Questions</h3>
          <div className="query-buttons">
            {sampleQueries.map((sample, index) => (
              <button
                key={index}
                className="sample-query-btn"
                onClick={() => setQuery(sample)}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* File Upload */}
        <div className="upload-section">
          <h3>📄 Upload Research Paper</h3>
          <input 
            type="file" 
            accept=".pdf,.txt,.docx" 
            onChange={handleFileUpload}
            className="file-input"
          />
          <p className="upload-help">Support formats: PDF, TXT, DOCX</p>
        </div>

        {/* Query Interface */}
        <div className="query-section">
          <form onSubmit={handleQuery}>
            <h3>❓ Ask Research Question</h3>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., What are recent advances in transformer architectures for NLP?"
              rows="3"
              className="query-input"
            />
            <button type="submit" disabled={loading} className="query-button">
              {loading ? '🔄 Processing with Gemini...' : '🔍 Search Research'}
            </button>
          </form>
        </div>

        {/* Response Display */}
        {response && (
          <div className="response-section">
            <h3>📋 Research Summary</h3>
            {response.error ? (
              <div className="error">{response.error}</div>
            ) : (
              <>
                <div className="answer">
                  <h4>🎯 Answer:</h4>
                  <div className="answer-content">
                    {response.answer.split('\n').map((line, index) => (
                      <p key={index}>{line}</p>
                    ))}
                  </div>
                </div>
                
                <div className="sources">
                  <h4>📚 Sources ({response.sources.length}):</h4>
                  {response.sources.map((source, index) => (
                    <div key={index} className="source-item">
                      <h5>
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          {source.title}
                        </a>
                      </h5>
                      <p><strong>Authors:</strong> {source.authors.join(', ')}</p>
                      <p><strong>Venue:</strong> {source.venue}</p>
                      <p><strong>Date:</strong> {source.date}</p>
                      <p><strong>Summary:</strong> {source.summary}</p>
                      <div className="relevance-score">
                        Relevance: {(source.relevance_score * 100).toFixed(1)}%
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="usage-info">
                  <div>💳 Credits used: <strong>{response.usage_count}</strong></div>
                  <div>🤖 Model: <strong>{response.model_used}</strong></div>
                  <div>📊 Embeddings: <strong>{response.embedding_model}</strong></div>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
