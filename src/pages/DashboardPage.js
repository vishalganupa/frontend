import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { documentsAPI, chatAPI, authAPI } from '../services/apiClient';
import '../styles/dashboard.css';

function DashboardPage() {
  const [documents, setDocuments] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [activeTab, setActiveTab] = useState('chat');
  const navigate = useNavigate();

  useEffect(() => {
    fetchUser();
    fetchDocuments();
    fetchChatHistory();
  }, []);

  const fetchUser = async () => {
    try {
      const response = await authAPI.getCurrentUser();
      setUser(response.data);
    } catch (err) {
      localStorage.removeItem('token');
      navigate('/login');
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await documentsAPI.list();
      setDocuments(response.data);
    } catch (err) {
      console.error('Failed to fetch documents', err);
    }
  };

  const fetchChatHistory = async () => {
    try {
      const response = await chatAPI.getHistory();
      setChatHistory(response.data);
    } catch (err) {
      console.error('Failed to fetch chat history', err);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      alert('⚠️ Please select a PDF file');
      return;
    }

    setLoading(true);
    try {
      await documentsAPI.upload(uploadFile);
      setUploadFile(null);
      document.getElementById('file-upload').value = '';
      fetchDocuments();
      alert('✅ Document uploaded successfully!');
    } catch (err) {
      alert('❌ Upload failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleWebsiteIngest = async (e) => {
    e.preventDefault();
    if (!websiteUrl) {
      alert('⚠️ Please enter a website URL');
      return;
    }

    setLoading(true);
    try {
      await documentsAPI.ingestWebsite(websiteUrl);
      setWebsiteUrl('');
      fetchDocuments();
      alert('✅ Website ingested successfully!');
    } catch (err) {
      alert('❌ Ingestion failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDocument = async (id, filename) => {
    if (!window.confirm(`Delete "${filename}"?`)) return;

    try {
      await documentsAPI.delete(id);
      fetchDocuments();
      alert('✅ Document deleted successfully');
    } catch (err) {
      alert('❌ Failed to delete document');
    }
  };

  const handleQuerySubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    if (documents.length === 0) {
      alert('⚠️ Please upload some documents first!');
      return;
    }

    setLoading(true);
    try {
      const response = await chatAPI.query(query);
      setChatHistory([response.data, ...chatHistory]);
      setQuery('');
      setActiveTab('chat');
    } catch (err) {
      alert('❌ Query failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear all chat history?')) return;

    try {
      await chatAPI.clearHistory();
      setChatHistory([]);
      alert('✅ Chat history cleared');
    } catch (err) {
      alert('❌ Failed to clear history');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo">🤖</div>
          <h1>RAG Dashboard</h1>
        </div>
        <div className="header-right">
          <div className="user-badge">
            <span className="user-icon">👤</span>
            <span className="username">{user?.username}</span>
          </div>
          <button onClick={handleLogout} className="btn-logout">
            <span>🚪</span> Logout
          </button>
        </div>
      </header>

      <div className="dashboard-container">
        <aside className="sidebar">
          <section className="sidebar-section">
            <h3>
              <span>📄</span> Upload PDF
            </h3>
            <form onSubmit={handleFileUpload}>
              <input
                id="file-upload"
                type="file"
                accept=".pdf"
                onChange={(e) => setUploadFile(e.target.files[0])}
                disabled={loading}
                className="file-input"
              />
              <button type="submit" disabled={!uploadFile || loading} className="btn-upload">
                {loading ? '⏳ Uploading...' : '⬆️ Upload'}
              </button>
            </form>
          </section>

          <section className="sidebar-section">
            <h3>
              <span>🌐</span> Ingest Website
            </h3>
            <form onSubmit={handleWebsiteIngest}>
              <input
                type="url"
                placeholder="https://example.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                disabled={loading}
                className="url-input"
              />
              <button type="submit" disabled={!websiteUrl || loading} className="btn-upload">
                {loading ? '⏳ Ingesting...' : '🔗 Ingest'}
              </button>
            </form>
          </section>

          <section className="sidebar-section documents-section">
            <h3>
              <span>📚</span> My Documents ({documents.length})
            </h3>
            <div className="documents-list">
              {documents.length === 0 ? (
                <div className="empty-state">
                  <p>📭 No documents yet</p>
                  <small>Upload a PDF or ingest a website to get started</small>
                </div>
              ) : (
                documents.map((doc) => (
                  <div key={doc.id} className="document-card">
                    <div className="doc-info">
                      <div className="doc-name">{doc.filename}</div>
                      <div className="doc-meta">
                        <span className="doc-type">{doc.doc_type}</span>
                        <span className="doc-chunks">{doc.chunk_count} chunks</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteDocument(doc.id, doc.filename)}
                      className="btn-delete"
                      title="Delete document"
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>

        <main className="main-content">
          <div className="chat-container">
            <div className="chat-header">
              <div className="tabs">
                <button
                  className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
                  onClick={() => setActiveTab('chat')}
                >
                  💬 Chat
                </button>
                <button
                  className={`tab ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => setActiveTab('history')}
                >
                  📜 History ({chatHistory.length})
                </button>
              </div>
              {chatHistory.length > 0 && (
                <button onClick={handleClearHistory} className="btn-clear">
                  🗑️ Clear History
                </button>
              )}
            </div>

            {activeTab === 'chat' && (
              <>
                <form onSubmit={handleQuerySubmit} className="query-form">
                  <input
                    type="text"
                    placeholder="Ask a question about your documents..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    disabled={loading}
                    className="query-input"
                  />
                  <button type="submit" disabled={loading || !query.trim()} className="btn-ask">
                    {loading ? '⏳' : '🚀'} Ask
                  </button>
                </form>

                <div className="chat-messages">
                  {chatHistory.length === 0 ? (
                    <div className="welcome-state">
                      <div className="welcome-icon">👋</div>
                      <h2>Welcome to Your RAG System!</h2>
                      <p>Upload documents and start asking questions to get AI-powered answers with source citations.</p>
                    </div>
                  ) : (
                    chatHistory.map((item, index) => (
                      <div key={index} className="message-card">
                        <div className="message-question">
                          <span className="message-icon">❓</span>
                          <div className="message-content">
                            <strong>Question:</strong>
                            <p>{item.query}</p>
                          </div>
                        </div>

                        <div className="message-answer">
                          <span className="message-icon">💡</span>
                          <div className="message-content">
                            <strong>Answer:</strong>
                            <p>{item.answer}</p>
                          </div>
                        </div>

                        {item.sources && item.sources.length > 0 && (
                          <div className="message-sources">
                            <span className="message-icon">📚</span>
                            <div className="message-content">
                              <strong>Sources:</strong>
                              <ul className="sources-list">
                                {item.sources.map((source, idx) => (
                                  <li key={idx}>
                                    <span className="source-name">{source.document_name}</span>
                                    <span className="source-chunk">Chunk {source.chunk_index}</span>
                                    <span className="source-score">
                                      {(source.similarity_score * 100).toFixed(1)}% match
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        <div className="message-time">
                          🕒 {new Date(item.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {activeTab === 'history' && (
              <div className="history-view">
                {chatHistory.length === 0 ? (
                  <div className="empty-state">
                    <p>📭 No chat history yet</p>
                  </div>
                ) : (
                  chatHistory.map((item, index) => (
                    <div key={index} className="history-card">
                      <div className="history-q">
                        <strong>Q:</strong> {item.query}
                      </div>
                      <div className="history-a">
                        <strong>A:</strong> {item.answer}
                      </div>
                      <div className="history-time">
                        {new Date(item.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default DashboardPage;