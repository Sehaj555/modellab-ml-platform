
import React, { useEffect, useState } from 'react';
import {
  FileText, Upload, RefreshCw, BookOpen, Trash2,
  MessageSquare, ArrowLeft, Send, FileSearch, Sparkles
} from 'lucide-react';

import { researchLibraryApi } from '../api/researchLibrary';
import { useToast } from '../context/ToastContext';

export const ResearchLibraryPage = () => {
  const toast = useToast();

  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [asking, setAsking] = useState(false);

  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const data = await researchLibraryApi.getDocuments();
      setDocuments(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load research papers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const openDocument = async (id) => {
    try {
      const data = await researchLibraryApi.getDocument(id);
      setSelectedDoc(data);
      setQaHistory([]);
      setQuestion('');
    } catch (err) {
      toast.error(err.message || 'Failed to load paper details.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!title.trim() || !file) {
      toast.error('Enter a title and select a PDF.');
      return;
    }

    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      toast.error('Only PDF files are allowed.');
      return;
    }

    if (!file.size || file.size > 25 * 1024 * 1024) {
      toast.error('PDF must be non-empty and no larger than 25 MB.');
      return;
    }

    try {
      setUploading(true);

      await researchLibraryApi.uploadDocument(title.trim(), file);

      toast.success('Research paper processed successfully.');
      setTitle('');
      setFile(null);
      e.target.reset();

      await loadDocuments();
    } catch (err) {
      toast.error(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}" permanently?`)) return;

    try {
      setDeleting(true);
      await researchLibraryApi.deleteDocument(doc.id);

      setDocuments((prev) => prev.filter((item) => item.id !== doc.id));
      setSelectedDoc(null);
      setQaHistory([]);

      toast.success('Research paper deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete paper.');
    } finally {
      setDeleting(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || !selectedDoc) return;

    const currentQuestion = question.trim();

    try {
      setAsking(true);
      setQuestion('');

      const result = await researchLibraryApi.askQuestion(
        selectedDoc.id,
        currentQuestion
      );

      setQaHistory((prev) => [...prev, result]);
    } catch (err) {
      setQuestion(currentQuestion);
      toast.error(err.message || 'Failed to generate an answer.');
    } finally {
      setAsking(false);
    }
  };

  const cardStyle = {
    background: 'var(--card)',
    border: '1px solid var(--line)',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: 'var(--card-shadow)',
  };

  const headingStyle = {
    color: '#1E1B4B',
    fontWeight: 750,
  };

  // --------------------------------------------------
  // DOCUMENT DETAIL VIEW
  // --------------------------------------------------

  if (selectedDoc) {
    const keyPoints = selectedDoc.key_points || [];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setSelectedDoc(null);
            setQaHistory([]);
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          <ArrowLeft size={15} />
          Back to Library
        </button>

        <div style={cardStyle}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
          }}>
            <div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#4F46E5',
              }}>
                <FileText size={22} />
                <span style={{ fontSize: '.8rem', fontWeight: 700 }}>
                  RESEARCH PAPER
                </span>
              </div>

              <h1 style={{
                ...headingStyle,
                fontSize: '1.5rem',
                marginTop: '12px',
              }}>
                {selectedDoc.title}
              </h1>

              <p style={{
                color: 'var(--text-muted)',
                fontSize: '.8rem',
                marginTop: '8px',
              }}>
                Status: {selectedDoc.status} · Paper ID: {selectedDoc.id}
              </p>
            </div>

            <button
              className="btn btn-danger btn-sm"
              disabled={deleting}
              onClick={() => handleDelete(selectedDoc)}
            >
              <Trash2 size={14} />
              {deleting ? 'Deleting...' : 'Delete Paper'}
            </button>
          </div>
        </div>

        {/* Revision Notes */}
        <div style={cardStyle}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '18px',
          }}>
            <BookOpen color="#4F46E5" size={21} />
            <h2 style={{ ...headingStyle, fontSize: '1.1rem' }}>
              AI Revision Notes
            </h2>
          </div>

          {keyPoints.length === 0 ? (
            <p style={{
              color: 'var(--text-muted)',
              fontSize: '.85rem',
            }}>
              No revision notes are available for this paper.
            </p>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              {keyPoints
                .slice()
                .sort((a, b) => a.position - b.position)
                .map((point) => (
                  <div
                    key={point.id}
                    style={{
                      borderLeft: '3px solid #818CF8',
                      padding: '4px 0 4px 14px',
                    }}
                  >
                    <h3 style={{
                      ...headingStyle,
                      fontSize: '.95rem',
                    }}>
                      {point.heading}
                    </h3>

                    <p style={{
                      color: 'var(--text-secondary)',
                      fontSize: '.85rem',
                      lineHeight: 1.7,
                      marginTop: '6px',
                      whiteSpace: 'pre-wrap',
                    }}>
                      {point.content}
                    </p>

                    {point.page_number != null && (
                      <span style={{
                        display: 'inline-block',
                        marginTop: '7px',
                        color: '#4F46E5',
                        fontSize: '.75rem',
                        fontWeight: 600,
                      }}>
                        Page {point.page_number}
                      </span>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* AI Question Answering */}
        <div style={cardStyle}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '8px',
          }}>
            <Sparkles size={21} color="#4F46E5" />
            <h2 style={{ ...headingStyle, fontSize: '1.1rem' }}>
              Ask This Research Paper
            </h2>
          </div>

          <p style={{
            fontSize: '.82rem',
            color: 'var(--text-muted)',
            marginBottom: '18px',
          }}>
            Ask questions and get answers grounded in the paper's content.
          </p>

          {selectedDoc.status !== 'COMPLETED' ? (
            <p style={{ color: '#B45309', fontSize: '.85rem' }}>
              This paper is not ready for questioning yet.
            </p>
          ) : (
            <>
              <form onSubmit={handleAsk} style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}>
                <input
                  className="input-base"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask something about this paper..."
                  maxLength={2000}
                  disabled={asking}
                />

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={asking || !question.trim()}
                >
                  {asking ? (
                    <RefreshCw size={16} style={{
                      animation: 'spin .8s linear infinite',
                    }} />
                  ) : (
                    <Send size={16} />
                  )}
                  Ask
                </button>
              </form>

              {asking && (
                <p style={{
                  color: 'var(--text-muted)',
                  fontSize: '.8rem',
                  marginTop: '12px',
                }}>
                  Searching the paper and generating an answer...
                </p>
              )}

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
                marginTop: '22px',
              }}>
                {qaHistory.map((item, index) => (
                  <div key={index} style={{
                    borderTop: '1px solid var(--line)',
                    paddingTop: '16px',
                  }}>
                    <div style={{
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'flex-start',
                    }}>
                      <MessageSquare size={17} color="#4F46E5" />
                      <strong style={{
                        color: '#1E1B4B',
                        fontSize: '.88rem',
                      }}>
                        {item.question}
                      </strong>
                    </div>

                    <p style={{
                      color: 'var(--text-secondary)',
                      fontSize: '.86rem',
                      lineHeight: 1.75,
                      marginTop: '12px',
                      whiteSpace: 'pre-wrap',
                    }}>
                      {item.answer}
                    </p>

                    {item.sources?.length > 0 && (
                      <div style={{ marginTop: '14px' }}>
                        <p style={{
                          color: 'var(--text-muted)',
                          fontSize: '.76rem',
                          fontWeight: 700,
                          marginBottom: '8px',
                        }}>
                          SOURCES
                        </p>

                        <div style={{
                          display: 'flex',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}>
                          {item.sources.map((source, i) => (
                            <span
                              key={i}
                              style={{
                                background: '#EEF2FF',
                                color: '#4338CA',
                                padding: '5px 9px',
                                borderRadius: '6px',
                                fontSize: '.74rem',
                              }}
                            >
                              Page {source.page_number} · Chunk {source.chunk_index}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN LIBRARY VIEW
  // --------------------------------------------------

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{
          fontSize: '1.75rem',
          fontWeight: 800,
          color: '#1E1B4B',
          letterSpacing: '-0.02em',
        }}>
          Research Library
        </h1>

        <p style={{
          fontSize: '.85rem',
          color: 'var(--text-secondary)',
          marginTop: '4px',
        }}>
          Upload research papers, explore revision notes, and ask questions using AI.
        </p>
      </div>

      {/* Upload */}
      <div className="card-surface" style={{ padding: '24px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '18px',
        }}>
          <Upload color="#4F46E5" size={20} />
          <h2 style={{ ...headingStyle, fontSize: '1.05rem' }}>
            Upload Research Paper
          </h2>
        </div>

        <form onSubmit={handleUpload} style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '15px',
        }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: '.82rem',
              fontWeight: 600,
              marginBottom: '6px',
              color: '#1E1B4B',
            }}>
              Paper Title
            </label>

            <input
              className="input-base"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter research paper title"
              maxLength={255}
              required
            />
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '.82rem',
              fontWeight: 600,
              marginBottom: '6px',
              color: '#1E1B4B',
            }}>
              PDF File
            </label>

            <input
              className="input-base"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />

            <p style={{
              fontSize: '.75rem',
              color: 'var(--text-muted)',
              marginTop: '6px',
            }}>
              PDF only · Maximum 25 MB
            </p>
          </div>

          {file && (
            <p style={{
              color: '#4F46E5',
              fontSize: '.8rem',
            }}>
              Selected: {file.name} ({(file.size / 1048576).toFixed(2)} MB)
            </p>
          )}

          <button
            className="btn btn-primary"
            type="submit"
            disabled={uploading}
            style={{ alignSelf: 'flex-start' }}
          >
            {uploading ? (
              <>
                <RefreshCw size={15} style={{
                  animation: 'spin .8s linear infinite',
                }} />
                Processing PDF...
              </>
            ) : (
              <>
                <Upload size={15} />
                Upload Paper
              </>
            )}
          </button>
        </form>
      </div>

      {/* Library */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
        }}>
          <div>
            <h2 style={{ ...headingStyle, fontSize: '1.1rem' }}>
              Your Research Papers
            </h2>
            <p style={{
              fontSize: '.78rem',
              color: 'var(--text-muted)',
              marginTop: '4px',
            }}>
              {documents.length} papers in your library
            </p>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={loadDocuments}
            disabled={loading}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>
            Loading research papers...
          </p>
        ) : documents.length === 0 ? (
          <div className="card-surface" style={{
            padding: '40px 20px',
            textAlign: 'center',
          }}>
            <BookOpen size={34} color="#818CF8" />
            <h3 style={{
              ...headingStyle,
              marginTop: '12px',
            }}>
              No research papers yet
            </h3>
            <p style={{
              color: 'var(--text-muted)',
              fontSize: '.82rem',
              marginTop: '6px',
            }}>
              Upload your first PDF to start building your research library.
            </p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '16px',
          }}>
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="card-surface card-hover"
                style={{ padding: '20px' }}
              >
                <FileText size={25} color="#4F46E5" />

                <h3 style={{
                  ...headingStyle,
                  fontSize: '.95rem',
                  marginTop: '12px',
                }}>
                  {doc.title}
                </h3>

                <p style={{
                  fontSize: '.76rem',
                  color: 'var(--text-muted)',
                  marginTop: '8px',
                }}>
                  Status: {doc.status}
                </p>

                <p style={{
                  fontSize: '.72rem',
                  color: 'var(--text-muted)',
                  marginTop: '4px',
                }}>
                  Added: {new Date(doc.created_at).toLocaleDateString()}
                </p>

                <button
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: '16px' }}
                  onClick={() => openDocument(doc.id)}
                >
                  <FileSearch size={14} />
                  Open Paper
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
