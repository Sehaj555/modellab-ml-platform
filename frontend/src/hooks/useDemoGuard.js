import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Guards mutating actions when the user is not authenticated.
 */
export const useDemoGuard = () => {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const guardAction = (actionFn, customMessage) => {
    return (...args) => {
      if (!isAuthenticated) {
        toast.info(
          customMessage || 'Please sign in to create or modify projects, experiments, and runs.',
          'Sign in required'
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
    isDemo: !isAuthenticated,
    guardAction,
  };
};
