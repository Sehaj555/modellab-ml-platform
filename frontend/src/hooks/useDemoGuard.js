import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Hook to guard mutating actions in Demo / Guest mode.
 * If user is in Demo mode or unauthenticated, it politely toasts an invite
 * and redirects to the login page.
 */
export const useDemoGuard = () => {
  const { isDemo, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const guardAction = (actionFn, customMessage) => {
    return (...args) => {
      if (isDemo || !isAuthenticated) {
        toast.info(
          customMessage || 'You are exploring in Demo mode (view only). Please log in to create or modify projects, experiments, and runs.',
          'Log in required'
        );
        navigate('/login');
        return;
      }
      if (typeof actionFn === 'function') {
        return actionFn(...args);
      }
    };
  };

  return {
    isDemo: Boolean(isDemo || !isAuthenticated),
    guardAction,
  };
};
