import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Sparkles,
  PanelRightClose,
  PanelRightOpen,
  Send,
  RefreshCw,
  Download,
} from 'lucide-react';
import { researchLibraryApi } from '../api/researchLibrary';
import { useToast } from '../context/ToastContext';

/**
 * Stage 6: Distraction-Free Focused Paper Reader
 * Full-viewport dark cosmic PDF reading environment with collapsible Notes & Grounded Q&A drawer.
 */
export const PaperReaderPage = () => {
  const { documentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [doc, setDoc] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [activePage, setActivePage] = useState(() => Number(searchParams.get('page')) || 1);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerTab, setDrawerTab] = useState('notes'); // 'notes' | 'qa'

  // Grounded Q&A state
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState([]);

  useEffect(() => {
    let createdObjectUrl = null;
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        const [meta, blobUrl] = await Promise.all([
          researchLibraryApi.getDocument(documentId),
          researchLibraryApi.fetchPdfBlobUrl(documentId).catch(() => null),
        ]);
        if (!mounted) {
          if (blobUrl) window.URL.revokeObjectURL(blobUrl);
          return;
        }
        createdObjectUrl = blobUrl;
        setDoc(meta);
        setPdfUrl(blobUrl);
      } catch (err) {
        toast.error(err.message || 'Unable to open paper.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
      if (createdObjectUrl) window.URL.revokeObjectURL(createdObjectUrl);
    };
  }, [documentId, toast]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || !doc) return;
    const q = question.trim();
    try {
      setAsking(true);
      setQuestion('');
      const res = await researchLibraryApi.askQuestion(doc.id, q);
      setQaHistory((prev) => [...prev, res]);
    } catch (err) {
      setQuestion(q);
      toast.error(err.message || 'Failed to answer question.');
    } finally {
      setAsking(false);
    }
  };

  const keyPoints = (doc?.key_points || []).slice().sort((a, b) => a.position - b.position);

  return (
    <div
      style={{
        height: '100vh',
        width: '100vw',
        background: 'var(--void)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Minimal Distraction-Free Top Bar */}
      <header
        style={{
          height: '58px',
          flexShrink: 0,
          padding: '0 20px',
          background: 'rgba(11, 13, 22, 0.94)',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/research-library')}
          >
            <ArrowLeft size={14} />
            <span>Library</span>
          </button>

          <div style={{ minWidth: 0 }}>
            <h1
              className="font-display"
              style={{
                fontSize: '0.98rem',
                color: 'var(--off-white)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {doc?.title || 'Loading paper…'}
            </h1>
            {doc?.authors && (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {doc.authors}
                {doc.publication_year ? ` · ${doc.publication_year}` : ''}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {pdfUrl && (
            <a
              href={pdfUrl}
              download={`${doc?.title || 'paper'}.pdf`}
              className="btn-icon"
              title="Download PDF"
              aria-label="Download PDF"
            >
              <Download size={14} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="btn btn-secondary btn-sm"
          >
            {drawerOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
            <span>{drawerOpen ? 'Focus Mode' : 'Notes & Q&A'}</span>
          </button>
        </div>
      </header>

      {/* Reading Canvas + Collapsible Companion Drawer */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
        {/* PDF Viewer Surface */}
        <main style={{ flex: 1, minWidth: 0, position: 'relative', background: '#0C0E17' }}>
          {loading ? (
            <div style={{ padding: 40, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="skeleton" style={{ width: 'min(760px, 90%)', height: '85%', borderRadius: 16 }} />
            </div>
          ) : pdfUrl ? (
            <iframe
              key={`${pdfUrl}-${activePage}`}
              title={doc?.title || 'Research paper PDF'}
              src={`${pdfUrl}#page=${activePage}`}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                background: '#11131E',
              }}
            />
          ) : (
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                color: 'var(--text-muted)',
                padding: 32,
                textAlign: 'center',
              }}
            >
              <BookOpen size={30} color="var(--violet)" />
              <div style={{ color: 'var(--off-white)', fontWeight: 600 }}>
                PDF preview unavailable
              </div>
              <p style={{ maxWidth: 420, fontSize: '0.86rem' }}>
                The stored PDF file could not be streamed. You can still read the extracted revision
                notes and ask grounded questions in the companion panel.
              </p>
            </div>
          )}
        </main>

        {/* Collapsible Side Companion Drawer */}
        {drawerOpen && (
          <aside
            aria-label="Paper reading companion"
            style={{
              width: 'min(390px, 42vw)',
              flexShrink: 0,
              borderLeft: '1px solid var(--glass-border)',
              background: 'rgba(13, 15, 25, 0.96)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
            }}
          >
            {/* Switcher */}
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--glass-border)' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  padding: 4,
                  borderRadius: '9999px',
                  background: 'rgba(10, 11, 18, 0.85)',
                  border: '1px solid var(--glass-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setDrawerTab('notes')}
                  style={{
                    flex: 1,
                    padding: '7px 12px',
                    borderRadius: '9999px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    fontWeight: drawerTab === 'notes' ? 700 : 500,
                    background: drawerTab === 'notes' ? 'var(--lime)' : 'transparent',
                    color: drawerTab === 'notes' ? 'var(--void)' : 'var(--text-secondary)',
                  }}
                >
                  Key Findings ({keyPoints.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('qa')}
                  style={{
                    flex: 1,
                    padding: '7px 12px',
                    borderRadius: '9999px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    fontWeight: drawerTab === 'qa' ? 700 : 500,
                    background: drawerTab === 'qa' ? 'var(--lime)' : 'transparent',
                    color: drawerTab === 'qa' ? 'var(--void)' : 'var(--text-secondary)',
                  }}
                >
                  Ask Paper
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {drawerTab === 'notes' ? (
                keyPoints.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No revision notes recorded for this paper.
                  </p>
                ) : (
                  keyPoints.map((kp) => (
                    <div
                      key={kp.id}
                      style={{
                        paddingLeft: 14,
                        borderLeft: '2px solid rgba(167, 139, 250, 0.45)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <h3 style={{ fontSize: '0.92rem', color: 'var(--off-white)' }}>{kp.heading}</h3>
                        {kp.page_number != null && (
                          <button
                            type="button"
                            onClick={() => setActivePage(kp.page_number)}
                            className="font-mono"
                            style={{
                              background:
                                activePage === kp.page_number ? 'var(--lime)' : 'var(--cyan-dim)',
                              color: activePage === kp.page_number ? 'var(--void)' : 'var(--cyan)',
                              border: '1px solid var(--cyan-border)',
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            Page {kp.page_number}
                          </button>
                        )}
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.68 }}>
                        {kp.content}
                      </p>
                    </div>
                  ))
                )
              ) : (
                <>
                  <form onSubmit={handleAsk} style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input-base"
                      style={{ borderRadius: '9999px', fontSize: '0.84rem' }}
                      placeholder="Ask about methods, results, equations…"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      disabled={asking || doc?.status !== 'COMPLETED'}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={asking || !question.trim() || doc?.status !== 'COMPLETED'}
                      aria-label="Ask paper"
                    >
                      {asking ? (
                        <RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                      ) : (
                        <Send size={14} />
                      )}
                    </button>
                  </form>

                  {qaHistory.length === 0 ? (
                    <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
                      <Sparkles size={16} color="var(--violet)" style={{ marginBottom: 6 }} />
                      <div>
                        Ask anything about this paper. Click any page citation badge in the answer to
                        jump directly to that page in the PDF.
                      </div>
                    </div>
                  ) : (
                    qaHistory.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          background: 'rgba(17, 19, 30, 0.85)',
                          border: '1px solid var(--glass-border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--off-white)' }}>
                          {item.question}
                        </div>
                        <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                          {item.answer}
                        </p>
                        {item.sources?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {item.sources.map((src, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => setActivePage(src.page_number || 1)}
                                className="font-mono"
                                style={{
                                  background: 'var(--violet-dim)',
                                  border: '1px solid var(--violet-border)',
                                  color: 'var(--lavender)',
                                  fontSize: '0.7rem',
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  cursor: 'pointer',
                                }}
                              >
                                Jump to Page {src.page_number}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
