import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logError } from '@/lib/logger';

export interface EmployeeSession {
  organizationId: string;
  organizationName: string;
  employeeId: string;
  employeeName: string;
  sessionToken: string;
}

interface EmployeeSessionContextType {
  employeeSession: EmployeeSession | null;
  setEmployeeSession: (session: EmployeeSession | null) => void;
  clearEmployeeSession: () => void;
  isEmployeeLoggedIn: boolean;
  isValidating: boolean;
  validateSession: () => Promise<boolean>;
  sessionToken: string | null;
}

const EmployeeSessionContext = createContext<EmployeeSessionContextType | undefined>(undefined);

const STORAGE_KEY = 'bilanapp_employee_session';

export const useEmployeeSession = () => {
  const context = useContext(EmployeeSessionContext);
  if (context === undefined) {
    throw new Error('useEmployeeSession must be used within an EmployeeSessionProvider');
  }
  return context;
};

export const EmployeeSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [employeeSession, setEmployeeSessionState] = useState<EmployeeSession | null>(null);
  const [isValidating, setIsValidating] = useState(true);

  // Validate session with server
  const validateSession = useCallback(async (): Promise<boolean> => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setEmployeeSessionState(null);
        return false;
      }

      const session = JSON.parse(stored) as EmployeeSession;
      
      if (!session.sessionToken) {
        sessionStorage.removeItem(STORAGE_KEY);
        setEmployeeSessionState(null);
        return false;
      }

      // Validate session token with server
      const { data, error } = await supabase.rpc('validate_employee_session', {
        _session_token: session.sessionToken
      });

      if (error) {
        logError('EmployeeSessionContext.validateSession', error);
        sessionStorage.removeItem(STORAGE_KEY);
        setEmployeeSessionState(null);
        return false;
      }

      const result = data as {
        valid: boolean;
        error?: string;
        employee_id?: string;
        employee_name?: string;
        organization_id?: string;
        organization_name?: string;
      };

      if (!result.valid) {
        sessionStorage.removeItem(STORAGE_KEY);
        setEmployeeSessionState(null);
        return false;
      }

      // Update session with server data
      const validatedSession: EmployeeSession = {
        organizationId: result.organization_id!,
        organizationName: result.organization_name!,
        employeeId: result.employee_id!,
        employeeName: result.employee_name!,
        sessionToken: session.sessionToken
      };

      setEmployeeSessionState(validatedSession);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(validatedSession));
      return true;
    } catch (error) {
      logError('EmployeeSessionContext.validateSession', error);
      sessionStorage.removeItem(STORAGE_KEY);
      setEmployeeSessionState(null);
      return false;
    }
  }, []);

  // Validate session on mount
  useEffect(() => {
    const init = async () => {
      setIsValidating(true);
      await validateSession();
      setIsValidating(false);
    };
    init();
  }, [validateSession]);

  const setEmployeeSession = useCallback((session: EmployeeSession | null) => {
    setEmployeeSessionState(session);
    if (session) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const clearEmployeeSession = useCallback(async () => {
    // Invalidate session on server
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const session = JSON.parse(stored) as EmployeeSession;
        if (session.sessionToken) {
          await supabase.rpc('invalidate_employee_session', {
            _session_token: session.sessionToken
          });
        }
      } catch (error) {
        logError('EmployeeSessionContext.clearEmployeeSession', error);
      }
    }
    
    setEmployeeSessionState(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const isEmployeeLoggedIn = !!employeeSession;
  const sessionToken = employeeSession?.sessionToken || null;

  return (
    <EmployeeSessionContext.Provider value={{ 
      employeeSession, 
      setEmployeeSession, 
      clearEmployeeSession,
      isEmployeeLoggedIn,
      isValidating,
      validateSession,
      sessionToken
    }}>
      {children}
    </EmployeeSessionContext.Provider>
  );
};
