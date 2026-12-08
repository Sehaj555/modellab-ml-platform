import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { miloApi } from '../api/milo';
import { useAuth } from './AuthContext';

const MiloContext = createContext(null);

export const MiloProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [contextState, setContextState] = useState({
    contextType: 'global',
    contextId: null,
    label: 'Workspace',
  });
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      mode: 'greet',
      content:
        "Hi! I'm Milo. Ask me to explain an ML metric, investigate why a run shifted, recommend your next experiment, or connect your papers to your runs.",
    },
  ]);
  const [sending, setSending] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(null);
  const [dismissedIds, setDismissedIds] = useState(() => new Set());

  const setMiloContext = useCallback((next) => {
    setContextState((prev) => {
      if (
        prev.contextType === next.contextType &&
        String(prev.contextId || '') === String(next.contextId || '') &&
        prev.label === next.label
      ) {
        return prev;
      }
      return {
        contextType: next.contextType || 'global',
        contextId: next.contextId ?? null,
        label: next.label || 'Workspace',
      };
    });
  }, []);

  // Fetch calm contextual suggestion whenever context changes (never intrusive)
  useEffect(() => {
    if (!isAuthenticated) {
      setActiveSuggestion(null);
      return;
    }
    let mounted = true;
    miloApi
      .getSuggestions(contextState.contextType, contextState.contextId)
      .then((list) => {
        if (!mounted) return;
        const first = list.find((s) => !dismissedIds.has(s.id)) || null;
        setActiveSuggestion(first);
      })
      .catch(() => {
        if (mounted) setActiveSuggestion(null);
      });
    return () => {
      mounted = false;
    };
  }, [isAuthenticated, contextState.contextType, contextState.contextId, dismissedIds]);

  const dismissSuggestion = useCallback((id) => {
    setDismissedIds((prev) => new Set(prev).add(id));
    setActiveSuggestion(null);
  }, []);

  const sendMessage = useCallback(
    async (text, mode = 'auto', overrideContext = null) => {
      const trimmed = (text || '').trim();
      if (!trimmed || sending) return;

      const ctx = overrideContext || contextState;
      const userMsg = { role: 'user', content: trimmed, mode };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const history = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const data = await miloApi.chat({
          message: trimmed,
          mode,
          contextType: ctx.contextType,
          contextId: ctx.contextId,
          history,
        });

        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            mode: data.mode || mode,
            contextLabel: data.context_label,
            content: data.reply,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            mode: 'error',
            content: err.message || 'I had trouble reaching the backend right now. Please try again.',
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [contextState, messages, sending]
  );

  const openMilo = useCallback(
    ({ mode = 'auto', prompt = '', context = null } = {}) => {
      if (context) {
        setMiloContext(context);
      }
      setIsOpen(true);
      if (prompt) {
        sendMessage(prompt, mode, context || contextState);
      }
    },
    [contextState, sendMessage, setMiloContext]
  );

  const clearConversation = useCallback(() => {
    setMessages([
      {
        role: 'assistant',
        mode: 'greet',
        content: `Fresh slate! I'm tuned into ${contextState.label}. What would you like to explore?`,
      },
    ]);
  }, [contextState.label]);

  return (
    <MiloContext.Provider
      value={{
        isOpen,
        setIsOpen,
        contextState,
        setMiloContext,
        messages,
        sending,
        sendMessage,
        openMilo,
        clearConversation,
        activeSuggestion,
        dismissSuggestion,
      }}
    >
      {children}
    </MiloContext.Provider>
  );
};

export const useMilo = () => {
  const ctx = useContext(MiloContext);
  if (!ctx) throw new Error('useMilo must be used within a MiloProvider');
  return ctx;
};
