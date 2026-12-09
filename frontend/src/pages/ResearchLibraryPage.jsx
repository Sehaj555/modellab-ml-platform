import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  BookOpen,
  Upload,
  Search,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  Trash2,
  Link2,
  Send,
  Layers,
  FlaskConical,
  X,
  Plus,
} from 'lucide-react';
import { researchLibraryApi } from '../api/researchLibrary';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { PaperThumbnail } from '../components/research/PaperThumbnail';
import { Milo3DViewport } from '../components/milo/MiloCompanion';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const ResearchLibraryPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { setMiloContext, openMilo } = useMilo();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [documents, setDocuments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [inspectorTab, setInspectorTab] = useState('overview'); // 'overview' | 'findings' | 'qa'
  const [loading, setLoading] = useState(true);

  // Filters & Semantic Search
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticMatches, setSemanticMatches] = useState(null);
  const [searchingSemantic, setSearchingSemantic] = useState(false);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'recent'
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'year' | 'title'

  // Upload Modal
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    authors: '',
    publication_year: '',
    topic_tags: '',
    file: null,
  });
  const [uploading, setUploading] = useState(false);

  // Link to Project/Experiment Modal
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [linkProjectId, setLinkProjectId] = useState('');
  const [linkExperiments, setLinkExperiments] = useState([]);
  const [linkExperimentId, setLinkExperimentId] = useState('');
  const [linking, setLinking] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Paper-specific Q&A (preserved per selected doc)
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaByDoc, setQaByDoc] = useState({});

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await researchLibraryApi.getDocuments();
      setDocuments(data);
      setSelectedId((prev) =>
        prev && data.some((d) => d.id === prev) ? prev : data[0]?.id ?? null
      );
    } catch (err) {
      toast.error(err.message || 'Failed to load research library.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments, refreshIndex]);

  // Live poll every 3 seconds while any paper is queued or actively processing in background
  useEffect(() => {
    const hasPending = documents.some(
      (d) => d.status === 'PENDING' || d.status === 'PROCESSING'
    );
    if (!hasPending) return undefined;
    const timer = setInterval(async () => {
      try {
        const fresh = await researchLibraryApi.getDocuments();
        setDocuments(fresh);
      } catch {
        // silent retry on next poll tick
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [documents]);

  // Extract unique topic tags across collection
  const allTopics = useMemo(() => {
    const set = new Set();
    documents.forEach((d) => (d.topic_tags || []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [documents]);

  // Filtered & sorted collection
  const visibleDocuments = useMemo(() => {
    let list = [...documents];

    if (semanticMatches) {
      const idOrder = new Map(semanticMatches.matches.map((m, idx) => [m.document_id, idx]));
      list = list
        .filter((d) => idOrder.has(d.id))
        .sort((a, b) => idOrder.get(a.id) - idOrder.get(b.id));
      return list;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (d) =>
          (d.title || '').toLowerCase().includes(q) ||
          (d.authors || '').toLowerCase().includes(q) ||
          (d.abstract || '').toLowerCase().includes(q) ||
          (d.topic_tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (topicFilter !== 'ALL') {
      list = list.filter((d) => (d.topic_tags || []).includes(topicFilter));
    }

    if (filterMode === 'recent') {
      const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
      const recent = list.filter((d) => new Date(d.created_at).getTime() >= cutoff);
      list = recent.length > 0 ? recent : list.slice(0, 5);
    }

    if (sortBy === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'year') {
      list.sort((a, b) => (b.publication_year || 0) - (a.publication_year || 0));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return list;
  }, [documents, searchQuery, semanticMatches, topicFilter, filterMode, sortBy]);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedId) || visibleDocuments[0] || null,
    [documents, selectedId, visibleDocuments]
  );

  useEffect(() => {
    if (selectedDoc) {
      setMiloContext({
        contextType: 'paper',
        contextId: selectedDoc.id,
        label: selectedDoc.title,
      });
    } else {
      setMiloContext({ contextType: 'global', contextId: null, label: 'Research Library' });
    }
  }, [selectedDoc, setMiloContext]);

  const featuredDoc = visibleDocuments[0] || null;
  const remainingDocs = visibleDocuments.slice(1);

  const handleSemanticSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSemanticMatches(null);
      return;
    }
    try {
      setSearchingSemantic(true);
      const res = await researchLibraryApi.searchSemantic(q);
      setSemanticMatches(res);
      if (res.matches?.length > 0) {
        setSelectedId(res.matches[0].document_id);
      }
    } catch (err) {
      toast.error(err.message || 'Semantic search unavailable right now.');
    } finally {
      setSearchingSemantic(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const { title, file, authors, publication_year, topic_tags } = uploadForm;
    if (!title.trim() || !file) {
      toast.error('Enter a paper title and select a PDF file.');
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files are supported.');
      return;
    }
    if (!file.size || file.size > 25 * 1024 * 1024) {
      toast.error('PDF must be non-empty and up to 25 MB.');
      return;
    }
    try {
      setUploading(true);
      const created = await researchLibraryApi.uploadDocument(title.trim(), file, {
        authors,
        publication_year: publication_year ? Number(publication_year) : undefined,
        topic_tags,
      });
      toast.success('Paper uploaded and queued for background indexing.');
      setIsUploadOpen(false);
      setUploadForm({ title: '', authors: '', publication_year: '', topic_tags: '', file: null });
      await loadDocuments();
      if (created?.id) setSelectedId(created.id);
    } catch (err) {
      toast.error(err.message || 'Paper upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRetryProcessing = async (docId) => {
    try {
      await researchLibraryApi.retryDocument(docId);
      toast.info('Re-queued paper for background indexing.');
      await loadDocuments();
    } catch (err) {
      toast.error(err.message || 'Failed to retry paper processing.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await researchLibraryApi.deleteDocument(deleteTarget.id);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      toast.success('Research paper removed.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete paper.');
    } finally {
      setDeleting(false);
    }
  };

  const openLinkModal = async () => {
    guardAction(async () => {
      setIsLinkOpen(true);
      try {
        const projList = await projectsApi.getProjects();
        setProjects(projList);
        if (projList.length > 0) {
          const firstId = String(projList[0].id);
          setLinkProjectId(firstId);
          const exps = await experimentsApi.getExperiments(firstId);
          setLinkExperiments(exps);
          setLinkExperimentId('');
        }
      } catch (err) {
        toast.error(err.message || 'Could not load projects');
      }
    }, 'Please sign in to link papers to experiments.')();
  };

  const handleLinkProjectChange = async (pid) => {
    setLinkProjectId(pid);
    setLinkExperimentId('');
    try {
      const exps = await experimentsApi.getExperiments(pid);
      setLinkExperiments(exps);
    } catch {
      setLinkExperiments([]);
    }
  };

  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!selectedDoc || !linkProjectId) return;
    try {
      setLinking(true);
      await researchLibraryApi.addLink(selectedDoc.id, {
        project_id: Number(linkProjectId),
        experiment_id: linkExperimentId ? Number(linkExperimentId) : null,
      });
      toast.success('Connected paper to research workspace.');
      setIsLinkOpen(false);
      await loadDocuments();
    } catch (err) {
      toast.error(err.message || 'Could not create link.');
    } finally {
      setLinking(false);
    }
  };

  const handleRemoveLink = async (linkId) => {
    if (!selectedDoc) return;
    try {
      await researchLibraryApi.removeLink(selectedDoc.id, linkId);
      toast.success('Link removed.');
      await loadDocuments();
    } catch (err) {
      toast.error(err.message || 'Could not remove link.');
    }
  };

  const handleAskPaper = async (e) => {
    e.preventDefault();
    if (!question.trim() || !selectedDoc) return;
    const q = question.trim();
    try {
      setAsking(true);
      setQuestion('');
      const res = await researchLibraryApi.askQuestion(selectedDoc.id, q);
      setQaByDoc((prev) => ({
        ...prev,
        [selectedDoc.id]: [...(prev[selectedDoc.id] || []), res],
      }));
    } catch (err) {
      setQuestion(q);
      toast.error(err.message || 'Failed to answer question.');
    } finally {
      setAsking(false);
    }
  };

  const openReader = (docId, page = 1) => {
    navigate(`/research-library/${docId}/read${page > 1 ? `?page=${page}` : ''}`);
  };

  const currentQa = selectedDoc ? qaByDoc[selectedDoc.id] || [] : [];
  const selectedKeyPoints = (selectedDoc?.key_points || [])
    .slice()
    .sort((a, b) => a.position - b.position);

  const overviewTakeaways =
    selectedDoc?.ai_takeaways?.length > 0
      ? selectedDoc.ai_takeaways
      : selectedKeyPoints.slice(0, 3).map((kp) => kp.heading);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      {/* =========================================================
          TOP ACADEMIC HEADER BAR (SPACIOUS & CALM)
         ========================================================= */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '14px',
              background: 'rgba(167, 139, 250, 0.14)',
              border: '1px solid rgba(167, 139, 250, 0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BookOpen size={22} color="var(--lavender)" />
          </div>
          <div>
            <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)' }}>
              Research Library
            </h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 3 }}>
              Papers, connected to your experiments.
            </p>
          </div>
        </div>

        {/* Search + Upload Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <form onSubmit={handleSemanticSearch} style={{ position: 'relative', width: 'min(320px, 72vw)' }}>
            <Search
              size={15}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="input-base"
              style={{
                paddingLeft: 40,
                paddingRight: searchQuery ? 36 : 16,
                borderRadius: '9999px',
                height: 42,
              }}
              placeholder="Search papers, topics, or concepts…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) setSemanticMatches(null);
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  setSemanticMatches(null);
                }}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={guardAction(() => setIsUploadOpen(true), 'Please sign in to upload papers.')}
            className="btn btn-primary"
          >
            <Upload size={15} />
            <span>Upload paper</span>
          </button>
        </div>
      </header>

      {/* =========================================================
          MAIN CONTENT: SPACIOUS CENTER COLLECTION + SERENE RIGHT INSPECTOR
         ========================================================= */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.95fr', gap: 28 }} className="library-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="skeleton" style={{ height: 190, borderRadius: 20 }} />
            <div className="skeleton" style={{ height: 84, borderRadius: 16 }} />
            <div className="skeleton" style={{ height: 84, borderRadius: 16 }} />
          </div>
          <div className="skeleton" style={{ height: 480, borderRadius: 20 }} />
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Your academic library is empty"
          description="Upload a PDF research paper to generate vector embeddings, structured revision notes, grounded Q&A, and project connections."
          actionLabel="Upload First Paper"
          onAction={guardAction(() => setIsUploadOpen(true), 'Please sign in to upload papers.')}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.25fr) minmax(320px, 0.92fr)',
            gap: '32px',
            alignItems: 'start',
          }}
          className="library-grid"
        >
          {/* ================= CENTER COLUMN: CURATED PAPER COLLECTION ================= */}
          <section aria-label="Paper collection" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Calm Filter Strip */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('all');
                    setTopicFilter('ALL');
                    setSemanticMatches(null);
                  }}
                  style={{
                    padding: '7px 15px',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border:
                      filterMode === 'all' && topicFilter === 'ALL' && !semanticMatches
                        ? '1px solid var(--lime)'
                        : '1px solid var(--glass-border)',
                    background:
                      filterMode === 'all' && topicFilter === 'ALL' && !semanticMatches
                        ? 'var(--lime)'
                        : 'rgba(17, 19, 30, 0.72)',
                    color:
                      filterMode === 'all' && topicFilter === 'ALL' && !semanticMatches
                        ? 'var(--void)'
                        : 'var(--text-secondary)',
                  }}
                >
                  All papers ({documents.length})
                </button>

                <button
                  type="button"
                  onClick={() => setFilterMode((m) => (m === 'recent' ? 'all' : 'recent'))}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border:
                      filterMode === 'recent'
                        ? '1px solid var(--violet-border)'
                        : '1px solid var(--glass-border)',
                    background:
                      filterMode === 'recent' ? 'var(--violet-dim)' : 'rgba(17, 19, 30, 0.72)',
                    color: filterMode === 'recent' ? 'var(--off-white)' : 'var(--text-secondary)',
                  }}
                >
                  Recently added
                </button>

                {allTopics.length > 0 && (
                  <select
                    aria-label="Filter by topic"
                    className="input-base"
                    style={{
                      width: 'auto',
                      padding: '6px 14px',
                      borderRadius: '9999px',
                      fontSize: '0.8rem',
                    }}
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                  >
                    <option value="ALL">Topics</option>
                    {allTopics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <select
                aria-label="Sort papers"
                className="input-base"
                style={{
                  width: 'auto',
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Sort: Newest</option>
                <option value="year">Sort: Publication Year</option>
                <option value="title">Sort: Title</option>
              </select>
            </div>

            {/* Semantic Search Indicator */}
            {semanticMatches && (
              <div
                style={{
                  padding: '10px 16px',
                  borderRadius: '14px',
                  background: 'rgba(110, 231, 224, 0.08)',
                  border: '1px solid rgba(110, 231, 224, 0.26)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  color: 'var(--cyan)',
                }}
              >
                <span>
                  {searchingSemantic
                    ? 'Running semantic vector search…'
                    : `${semanticMatches.matches.length} ${semanticMatches.mode} match${semanticMatches.matches.length === 1 ? '' : 'es'} for "${semanticMatches.query}"`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSemanticMatches(null);
                    setSearchQuery('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--off-white)',
                    cursor: 'pointer',
                    fontSize: '0.76rem',
                  }}
                >
                  Clear
                </button>
              </div>
            )}

            {visibleDocuments.length === 0 ? (
              <div
                className="cosmic-panel"
                style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}
              >
                No papers match your current search or filter.
              </div>
            ) : (
              <>
                {/* Featured Paper Spotlight Card (Spacious & Editorial) */}
                {featuredDoc && (
                  <article
                    onClick={() => setSelectedId(featuredDoc.id)}
                    style={{
                      padding: '24px',
                      borderRadius: '22px',
                      cursor: 'pointer',
                      background:
                        'linear-gradient(145deg, rgba(28, 31, 48, 0.88) 0%, rgba(14, 16, 26, 0.94) 100%)',
                      border:
                        selectedDoc?.id === featuredDoc.id
                          ? '1px solid rgba(183, 255, 74, 0.45)'
                          : '1px solid rgba(167, 139, 250, 0.22)',
                      boxShadow:
                        selectedDoc?.id === featuredDoc.id
                          ? '0 20px 50px -18px rgba(0, 0, 0, 0.8), 0 0 32px -14px rgba(183, 255, 74, 0.25)'
                          : 'var(--shadow-card)',
                      display: 'grid',
                      gridTemplateColumns: '148px minmax(0, 1fr)',
                      gap: '22px',
                      alignItems: 'center',
                      transition: 'all var(--transition-smooth)',
                    }}
                    className="featured-paper-card"
                  >
                    <PaperThumbnail seed={featuredDoc.id} width={148} height={148} radius={16} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <span className="cosmic-pill" style={{ fontSize: '0.67rem', padding: '4px 10px' }}>
                          <Sparkles size={11} color="var(--violet)" />
                          <span>Featured Paper</span>
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {featuredDoc.publication_year ||
                            new Date(featuredDoc.created_at).getFullYear()}
                        </span>
                      </div>

                      <h2
                        className="font-display"
                        style={{
                          fontSize: '1.3rem',
                          color: 'var(--off-white)',
                          lineHeight: 1.25,
                        }}
                      >
                        {featuredDoc.title}
                      </h2>

                      {featuredDoc.authors && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {featuredDoc.authors}
                        </div>
                      )}

                      <p
                        style={{
                          fontSize: '0.84rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.6,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {featuredDoc.abstract ||
                          featuredDoc.key_points?.[0]?.content ||
                          'Processed and indexed for semantic retrieval and citation-backed Q&A.'}
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: '4px',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {(featuredDoc.topic_tags || []).slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              style={{
                                fontSize: '0.72rem',
                                padding: '4px 11px',
                                borderRadius: '999px',
                                background: 'rgba(167, 139, 250, 0.12)',
                                border: '1px solid rgba(167, 139, 250, 0.24)',
                                color: 'var(--lavender)',
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openReader(featuredDoc.id);
                          }}
                          title="Open in focused reader"
                          aria-label={`Read ${featuredDoc.title}`}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            border: 'none',
                            background: 'var(--lime)',
                            color: 'var(--void)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          <ArrowRight size={15} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  </article>
                )}

                {/* Calm Vertical Paper List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {remainingDocs.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    const isReady = doc.status === 'COMPLETED';
                    const isProcessing = doc.status === 'PROCESSING' || doc.status === 'PENDING';

                    return (
                      <article
                        key={doc.id}
                        onClick={() => setSelectedId(doc.id)}
                        style={{
                          padding: '15px 18px',
                          borderRadius: '18px',
                          cursor: 'pointer',
                          background: isSelected
                            ? 'rgba(26, 29, 43, 0.92)'
                            : 'rgba(17, 19, 30, 0.68)',
                          border: isSelected
                            ? '1px solid rgba(167, 139, 250, 0.45)'
                            : '1px solid var(--glass-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px',
                          transition: 'all var(--transition-fast)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
                          <PaperThumbnail seed={doc.id} width={68} height={54} radius={11} />
                          <div style={{ minWidth: 0 }}>
                            <h3
                              className="font-display"
                              style={{
                                fontSize: '0.98rem',
                                fontWeight: 600,
                                color: 'var(--off-white)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {doc.title}
                            </h3>
                            <div
                              style={{
                                fontSize: '0.77rem',
                                color: 'var(--text-muted)',
                                marginTop: 4,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {doc.authors ? `${doc.authors} · ` : ''}
                              {doc.publication_year || new Date(doc.created_at).getFullYear()}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              color: isReady
                                ? 'var(--lime)'
                                : isProcessing
                                ? 'var(--cyan)'
                                : 'var(--coral)',
                            }}
                          >
                            {isReady ? (
                              <CheckCircle2 size={14} />
                            ) : isProcessing ? (
                              <RefreshCw size={13} style={{ animation: 'spin 1.1s linear infinite' }} />
                            ) : null}
                            <span>{isReady ? 'Processed' : isProcessing ? 'Processing…' : 'Failed'}</span>
                          </span>

                          <button
                            type="button"
                            className="btn-icon"
                            style={{ width: 32, height: 32 }}
                            title="Open distraction-free reader"
                            aria-label={`Open ${doc.title} in reader`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openReader(doc.id);
                            }}
                          >
                            <ExternalLink size={14} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* ================= RIGHT COLUMN: SERENE PAPER INSPECTOR ================= */}
          {selectedDoc && (
            <aside
              aria-label="Selected paper insights"
              className="cosmic-panel"
              style={{
                padding: '26px',
                position: 'sticky',
                top: '82px',
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              {/* Paper Title Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ minWidth: 0 }}>
                  <h2
                    className="font-display"
                    style={{ fontSize: '1.28rem', color: 'var(--off-white)', lineHeight: 1.25 }}
                  >
                    {selectedDoc.title}
                  </h2>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    {selectedDoc.authors ? `${selectedDoc.authors} · ` : ''}
                    {selectedDoc.publication_year || new Date(selectedDoc.created_at).getFullYear()}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    title="Open distraction-free PDF reader"
                    aria-label="Open PDF reader"
                    onClick={() => openReader(selectedDoc.id)}
                  >
                    <ExternalLink size={14} color="var(--lime)" />
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    title="Delete paper"
                    aria-label="Delete paper"
                    style={{ color: 'var(--coral)' }}
                    onClick={() => setDeleteTarget(selectedDoc)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Live Background Processing / Retry Banner */}
              {(selectedDoc.status === 'PENDING' || selectedDoc.status === 'PROCESSING') && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: 'rgba(110, 231, 224, 0.08)',
                    border: '1px solid rgba(110, 231, 224, 0.28)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.8rem',
                    color: 'var(--cyan)',
                  }}
                >
                  <RefreshCw size={14} style={{ animation: 'spin 1.1s linear infinite', flexShrink: 0 }} />
                  <span>Indexing PDF text, embeddings, and key takeaways in the background…</span>
                </div>
              )}

              {selectedDoc.status === 'FAILED' && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: 'var(--status-failed-bg)',
                    border: '1px solid var(--status-failed-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    fontSize: '0.8rem',
                    color: 'var(--coral)',
                  }}
                >
                  <span>Background PDF indexing failed.</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleRetryProcessing(selectedDoc.id)}
                  >
                    <RefreshCw size={12} />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {/* Clean 3-Tab Switcher (One focused surface at a time!) */}
              <div
                role="tablist"
                aria-label="Paper detail views"
                style={{
                  display: 'flex',
                  gap: '6px',
                  padding: '4px',
                  borderRadius: '9999px',
                  background: 'rgba(10, 11, 18, 0.72)',
                  border: '1px solid var(--glass-border)',
                }}
              >
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'findings', label: `Key findings (${selectedKeyPoints.length})` },
                  { id: 'qa', label: 'Ask paper' },
                ].map((tab) => {
                  const active = inspectorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setInspectorTab(tab.id)}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '9999px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        fontWeight: active ? 700 : 500,
                        background: active ? 'var(--lime)' : 'transparent',
                        color: active ? 'var(--void)' : 'var(--text-secondary)',
                        transition: 'all var(--transition-fast)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: OVERVIEW */}
              {inspectorTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  <div>
                    <h3 style={{ fontSize: '0.86rem', color: 'var(--off-white)', marginBottom: 8 }}>
                      Abstract
                    </h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {selectedDoc.abstract ||
                        selectedKeyPoints[0]?.content ||
                        'Open the distraction-free reader or switch to Key findings to explore the extracted revision notes for this paper.'}
                    </p>
                  </div>

                  {overviewTakeaways.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '0.86rem', color: 'var(--off-white)', marginBottom: 10 }}>
                        Key takeaways
                      </h3>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {overviewTakeaways.slice(0, 3).map((item, idx) => (
                          <li
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 10,
                              fontSize: '0.84rem',
                              color: 'var(--text-secondary)',
                              lineHeight: 1.55,
                            }}
                          >
                            <CheckCircle2
                              size={15}
                              color="var(--lime)"
                              style={{ flexShrink: 0, marginTop: 3 }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Linked Projects & Experiments */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 10,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: 'var(--off-white)',
                        }}
                      >
                        <Link2 size={14} color="var(--violet)" />
                        Connected to
                      </span>
                      <button
                        type="button"
                        onClick={openLinkModal}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 10px', fontSize: '0.74rem', color: 'var(--lavender)' }}
                      >
                        <Plus size={12} />
                        <span>Link</span>
                      </button>
                    </div>

                    {(selectedDoc.links || []).length === 0 ? (
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Not linked to any project or experiment yet.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {selectedDoc.links.map((lk) => (
                          <div
                            key={lk.id}
                            style={{
                              padding: '10px 12px',
                              borderRadius: '12px',
                              background: 'rgba(10, 11, 18, 0.58)',
                              border: '1px solid var(--glass-border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <Link
                              to={lk.project_id ? `/projects/${lk.project_id}` : '/projects'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 9,
                                textDecoration: 'none',
                                fontSize: '0.82rem',
                                color: 'var(--off-white)',
                                minWidth: 0,
                              }}
                            >
                              {lk.experiment_id ? (
                                <FlaskConical size={14} color="var(--cyan)" />
                              ) : (
                                <Layers size={14} color="var(--violet)" />
                              )}
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {lk.experiment_name
                                  ? `${lk.experiment_name}${lk.project_name ? ` (${lk.project_name})` : ''}`
                                  : lk.project_name || `Project #${lk.project_id}`}
                              </span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleRemoveLink(lk.id)}
                              aria-label="Unlink"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-dim)',
                                cursor: 'pointer',
                                padding: 2,
                              }}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: KEY FINDINGS (AI REVISION NOTES WITH PAGE CITATIONS) */}
              {inspectorTab === 'findings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '420px', overflowY: 'auto', paddingRight: 4 }}>
                  {selectedKeyPoints.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px' }}>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        No structured revision notes generated for this paper yet.
                      </p>
                      <button
                        type="button"
                        onClick={guardAction(() => handleRetryProcessing(selectedDoc.id), 'Please sign in to generate findings.')}
                        className="btn btn-secondary"
                        style={{ padding: '7px 14px', fontSize: '0.78rem' }}
                      >
                        <Sparkles size={13} />
                        <span>Generate Key Findings</span>
                      </button>
                    </div>
                  ) : (
                    selectedKeyPoints.map((kp) => (
                      <div
                        key={kp.id}
                        style={{
                          paddingLeft: '14px',
                          borderLeft: '2px solid rgba(167, 139, 250, 0.45)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                          <h4 style={{ fontSize: '0.9rem', color: 'var(--off-white)' }}>{kp.heading}</h4>
                          {kp.page_number != null && (
                            <button
                              type="button"
                              onClick={() => openReader(selectedDoc.id, kp.page_number)}
                              className="font-mono"
                              style={{
                                background: 'var(--cyan-dim)',
                                border: '1px solid var(--cyan-border)',
                                color: 'var(--cyan)',
                                fontSize: '0.68rem',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              p. {kp.page_number}
                            </button>
                          )}
                        </div>
                        <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                          {kp.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: PAPER-SPECIFIC RAG Q&A */}
              {inspectorTab === 'qa' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {selectedDoc.status !== 'COMPLETED' ? (
                    <p style={{ fontSize: '0.84rem', color: 'var(--peach)' }}>
                      This paper is still processing and isn&apos;t ready for grounded Q&amp;A yet.
                    </p>
                  ) : (
                    <>
                      <form onSubmit={handleAskPaper} style={{ display: 'flex', gap: '8px' }}>
                        <input
                          className="input-base"
                          style={{ borderRadius: '9999px', fontSize: '0.84rem' }}
                          placeholder="Ask a question grounded in this PDF…"
                          value={question}
                          onChange={(e) => setQuestion(e.target.value)}
                          disabled={asking}
                          maxLength={2000}
                        />
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={asking || !question.trim()}
                          aria-label="Send question"
                        >
                          {asking ? (
                            <RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                          ) : (
                            <Send size={14} />
                          )}
                        </button>
                      </form>

                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px',
                          maxHeight: '340px',
                          overflowY: 'auto',
                        }}
                      >
                        {currentQa.length === 0 ? (
                          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                            Answers are grounded strictly in the paper&apos;s vector-retrieved chunks
                            and cite exact page numbers.
                          </p>
                        ) : (
                          currentQa.map((item, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '14px',
                                borderRadius: '14px',
                                background: 'rgba(10, 11, 18, 0.65)',
                                border: '1px solid var(--glass-border)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                              }}
                            >
                              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--off-white)' }}>
                                {item.question}
                              </div>
                              <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.68, whiteSpace: 'pre-wrap' }}>
                                {item.answer}
                              </p>
                              {item.sources?.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                  {item.sources.map((src, sIdx) => (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() => openReader(selectedDoc.id, src.page_number || 1)}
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
                                      Page {src.page_number}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Expressive 3D Milo Research Connection Card (Matching Reference #4) */}
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: '18px',
                  background:
                    'linear-gradient(135deg, rgba(167, 139, 250, 0.16) 0%, rgba(14, 16, 30, 0.92) 70%, rgba(183, 255, 74, 0.08) 100%)',
                  border: '1px solid rgba(167, 139, 250, 0.34)',
                  boxShadow: '0 14px 36px -14px rgba(167, 139, 250, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {selectedDoc.links?.length > 0
                      ? `This paper is connected to ${selectedDoc.links[0].project_name || 'your project'}. It may help explain changes in your experiments.`
                      : 'Ask me to explain key concepts from this paper or connect its methods to your active projects.'}
                  </div>
                  <button
                    type="button"
                    className="btn btn-violet btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() =>
                      openMilo({
                        mode: 'connect',
                        context: {
                          contextType: 'paper',
                          contextId: selectedDoc.id,
                          label: selectedDoc.title,
                        },
                        prompt: `How does "${selectedDoc.title}" connect to my active projects and experiments?`,
                      })
                    }
                  >
                    <Sparkles size={13} color="var(--lime)" />
                    <span>Ask Milo →</span>
                  </button>
                </div>

                <div style={{ margin: '-12px -8px -12px 0' }}>
                  <Milo3DViewport mode="wave" size={96} />
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Upload Paper Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => !uploading && setIsUploadOpen(false)}
        title="Upload Research Paper"
        subtitle="PDF is extracted, chunked into 3072-d pgvector embeddings, and summarized automatically."
      >
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          <div>
            <label htmlFor="paper-title" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Paper Title *
            </label>
            <input
              id="paper-title"
              type="text"
              required
              maxLength={255}
              className="input-base"
              placeholder="e.g. Rethinking Dataset Shift in Image Classification"
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              autoFocus
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 12 }}>
            <div>
              <label htmlFor="paper-authors" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Authors (optional)
              </label>
              <input
                id="paper-authors"
                type="text"
                className="input-base"
                placeholder="Auto-extracted if blank"
                value={uploadForm.authors}
                onChange={(e) => setUploadForm({ ...uploadForm, authors: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="paper-year" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Year
              </label>
              <input
                id="paper-year"
                type="number"
                min="1950"
                max="2035"
                className="input-base font-mono"
                placeholder="2024"
                value={uploadForm.publication_year}
                onChange={(e) => setUploadForm({ ...uploadForm, publication_year: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="paper-tags" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Topic Tags (optional, comma-separated)
            </label>
            <input
              id="paper-tags"
              type="text"
              className="input-base"
              placeholder="Dataset Shift, Domain Adaptation"
              value={uploadForm.topic_tags}
              onChange={(e) => setUploadForm({ ...uploadForm, topic_tags: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="paper-pdf" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              PDF File * (max 25 MB)
            </label>
            <input
              id="paper-pdf"
              type="file"
              accept=".pdf,application/pdf"
              required
              className="input-base"
              onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={uploading}
              onClick={() => setIsUploadOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? (
                <>
                  <RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  <span>Processing PDF…</span>
                </>
              ) : (
                <>
                  <Upload size={14} />
                  <span>Upload &amp; Index</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Link Paper Modal */}
      <Modal
        isOpen={isLinkOpen}
        onClose={() => setIsLinkOpen(false)}
        title="Connect Paper to Research"
        subtitle={`Link "${selectedDoc?.title || ''}" to a project or specific experiment.`}
      >
        <form onSubmit={handleCreateLink} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="link-proj" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Project *
            </label>
            <select
              id="link-proj"
              required
              className="input-base"
              value={linkProjectId}
              onChange={(e) => handleLinkProjectChange(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="link-exp" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Experiment (optional)
            </label>
            <select
              id="link-exp"
              className="input-base"
              value={linkExperimentId}
              onChange={(e) => setLinkExperimentId(e.target.value)}
            >
              <option value="">Link to entire project</option>
              {linkExperiments.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsLinkOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={linking || !linkProjectId}>
              {linking ? 'Linking…' : 'Connect'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Research Paper"
        message={`Permanently delete "${deleteTarget?.title || ''}" along with its embeddings and revision notes?`}
        confirmText="Delete Paper"
        isLoading={deleting}
      />

      <style>{`
        @media (max-width: 1040px) {
          .library-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 600px) {
          .featured-paper-card {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
