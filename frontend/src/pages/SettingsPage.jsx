import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  Trash2,
  ShieldCheck,
  Terminal,
  User as UserIcon,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { apiKeysApi } from '../api/apiKeys';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/common/ConfirmModal';

export const SettingsPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyName, setKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [me, list] = await Promise.all([
        apiKeysApi.getMe().catch(() => null),
        apiKeysApi.listKeys(),
      ]);
      setProfile(me);
      setKeys(list);
    } catch (err) {
      toast.error(err.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (!keyName.trim()) return;
    setCreating(true);
    try {
      const created = await apiKeysApi.createKey(keyName.trim());
      setNewlyCreatedKey(created);
      setKeyName('');
      toast.success('API key generated. Copy it now — it will not be shown again.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await apiKeysApi.revokeKey(revokeTarget.id);
      toast.success(`Revoked API key "${revokeTarget.name}"`);
      if (newlyCreatedKey?.id === revokeTarget.id) {
        setNewlyCreatedKey(null);
      }
      setRevokeTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to revoke API key');
    } finally {
      setRevoking(false);
    }
  };

  const handleCopy = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const apiBase = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
  const sdkSnippet = `from modellab import ModelLab

client = ModelLab(
    api_key="${newlyCreatedKey ? newlyCreatedKey.api_key : 'mlk_your_api_key_here'}",
    base_url="${apiBase}",
)

experiment = client.create_experiment(
    project="Customer Churn Prediction",
    name="XGBoost Hyperparameter Sweep",
)

with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
    run.log_param("learning_rate", 0.05)
    run.log_param("max_depth", 6)
    run.log_metric("accuracy", 0.918)
    run.log_metric("f1_score", 0.892)`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', maxWidth: '1040px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="cosmic-pill" style={{ marginBottom: 12 }}>
            <ShieldCheck size={12} color="var(--lime)" />
            <span>RESEARCHER SETTINGS & SDK ACCESS</span>
          </span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', color: 'var(--off-white)', marginTop: 10 }}>
            Account & API Keys
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
            Manage your researcher identity and personal API keys for logging runs from the Python SDK.
          </p>
        </div>

        <Link to="/docs" className="btn btn-secondary btn-sm">
          <span>SDK & API Docs</span>
          <ExternalLink size={14} />
        </Link>
      </div>

      {/* Researcher Profile Strip */}
      <section className="cosmic-panel" style={{ padding: '22px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(167,139,250,0.3) 0%, rgba(110,231,224,0.18) 100%)',
              border: '1px solid var(--violet-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserIcon size={22} color="var(--lavender)" />
          </div>
          <div>
            <div className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--off-white)' }}>
              {profile?.email || user?.email || 'Authenticated Researcher'}
            </div>
            <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 3 }}>
              User ID #{profile?.id ?? '—'} · Joined{' '}
              {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'Active session'}
            </div>
          </div>
        </div>

        <span
          className="font-mono"
          style={{
            padding: '5px 12px',
            borderRadius: '9999px',
            fontSize: '0.74rem',
            background: 'var(--lime-dim)',
            border: '1px solid var(--lime-border)',
            color: 'var(--lime)',
          }}
        >
          ACTIVE ACCOUNT
        </span>
      </section>

      {/* Generate New API Key */}
      <section className="cosmic-panel" style={{ padding: '26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <KeyRound size={18} color="var(--lime)" />
          <h2 className="font-display" style={{ fontSize: '1.18rem', color: 'var(--off-white)' }}>
            Personal API Keys
          </h2>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
          Use API keys to authenticate the ModelLab Python SDK via <code className="font-mono">X-API-Key</code> or{' '}
          <code className="font-mono">Authorization: Bearer</code> without storing your password in training scripts.
        </p>

        <form onSubmit={handleCreateKey} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
          <input
            type="text"
            required
            maxLength={120}
            className="input-base"
            style={{ flex: '1 1 260px', height: 42 }}
            placeholder="Key label, e.g. Colab GPU Notebook or Lab Workstation"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
          />
          <button type="submit" disabled={creating} className="btn btn-primary" style={{ height: 42 }}>
            <Plus size={15} />
            <span>{creating ? 'Generating…' : 'Generate API Key'}</span>
          </button>
        </form>

        {/* One-time reveal banner */}
        {newlyCreatedKey && (
          <div
            role="status"
            style={{
              padding: '16px 18px',
              borderRadius: '14px',
              background: 'rgba(183, 255, 74, 0.08)',
              border: '1px solid rgba(183, 255, 74, 0.42)',
              marginBottom: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--lime)', fontSize: '0.84rem', fontWeight: 600 }}>
              <AlertTriangle size={15} />
              <span>Copy your new API key now — for security, it will never be displayed in full again.</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <code
                className="font-mono"
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: 'rgba(10, 11, 18, 0.85)',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--off-white)',
                  fontSize: '0.82rem',
                  wordBreak: 'break-all',
                }}
              >
                {newlyCreatedKey.api_key}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(newlyCreatedKey.api_key, setCopiedKey)}
                className="btn btn-secondary btn-sm"
              >
                {copiedKey ? <Check size={14} color="var(--lime)" /> : <Copy size={14} />}
                <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Keys Table */}
        {loading ? (
          <div className="skeleton" style={{ height: 96, borderRadius: 12 }} />
        ) : keys.length === 0 ? (
          <div
            style={{
              padding: '28px 20px',
              textAlign: 'center',
              borderRadius: '14px',
              background: 'rgba(10, 11, 18, 0.5)',
              border: '1px dashed var(--glass-border)',
              color: 'var(--text-muted)',
              fontSize: '0.86rem',
            }}
          >
            No API keys created yet. Generate one above to connect your Python training scripts.
          </div>
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key Prefix</th>
                  <th>Created</th>
                  <th>Last Used</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td style={{ fontWeight: 600, color: 'var(--off-white)' }}>{k.name}</td>
                    <td className="font-mono" style={{ color: 'var(--cyan)', fontSize: '0.8rem' }}>
                      {k.key_prefix}••••••••
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString() : 'Never used'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(k)}
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--coral)' }}
                      >
                        <Trash2 size={13} />
                        <span>Revoke</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Python SDK Snippet */}
      <section className="cosmic-panel" style={{ padding: '24px 26px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Terminal size={16} color="var(--cyan)" />
            <h3 className="font-display" style={{ fontSize: '1.05rem', color: 'var(--off-white)' }}>
              Python SDK Quickstart
            </h3>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(sdkSnippet, setCopiedSnippet)}
            className="btn btn-secondary btn-sm"
          >
            {copiedSnippet ? <Check size={13} color="var(--lime)" /> : <Copy size={13} />}
            <span>{copiedSnippet ? 'Copied' : 'Copy Snippet'}</span>
          </button>
        </div>

        <pre
          className="font-mono"
          style={{
            padding: '16px 18px',
            borderRadius: '14px',
            background: 'rgba(10, 11, 18, 0.85)',
            border: '1px solid var(--glass-border)',
            color: 'var(--off-white)',
            fontSize: '0.8rem',
            lineHeight: 1.65,
            overflowX: 'auto',
            margin: 0,
          }}
        >
          {sdkSnippet}
        </pre>
      </section>

      <ConfirmModal
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleRevoke}
        loading={revoking}
        title="Revoke API Key?"
        message={`Any training script using "${revokeTarget?.name}" (${revokeTarget?.key_prefix}••••) will immediately lose API access.`}
        confirmText="Revoke Key"
      />
    </div>
  );
};
