import { useState, useEffect, useCallback } from 'react';
import { executorService } from '@/services/executorService';
import type { ExecutionLog } from '@/components/AgentTerminal';

/**
 * Hook to track execution logs in real-time
 * Subscribes to executor events and converts them to log entries
 */
export function useExecutionLogs(executionId?: string) {
  const [logs, setLogs] = useState<ExecutionLog[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed' | 'failed'>('idle');

  const addLog = useCallback((
    type: ExecutionLog['type'],
    message: string,
    stepIndex?: number
  ) => {
    const log: ExecutionLog = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      type,
      message,
      stepIndex
    };
    setLogs(prev => [...prev, log]);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
    setCurrentStep(0);
    setStatus('idle');
  }, []);

  useEffect(() => {
    // Subscribe to executor events
    const unsubscribe = executorService.onEvent((event) => {
      // Filter by execution ID if specified
      if (executionId && event.executionId !== executionId) return;

      switch (event.type) {
        case 'started':
          setStatus('running');
          addLog('info', '🚀 Execution started');
          break;

        case 'step_start':
          setCurrentStep(event.stepIndex !== undefined ? event.stepIndex + 1 : 0);
          addLog('command', `▶ Starting step ${(event.stepIndex ?? 0) + 1}: ${event.stepId || 'unknown'}`, event.stepIndex);
          break;

        case 'step_complete':
          addLog('success', `✓ Step ${(event.stepIndex ?? 0) + 1} completed`, event.stepIndex);
          break;

        case 'step_failed':
          addLog('error', `✗ Step ${(event.stepIndex ?? 0) + 1} failed: ${event.message || 'Unknown error'}`, event.stepIndex);
          break;

        case 'blocked':
          addLog('warning', `⚠ Blocked: ${event.message || 'Access denied'}`, event.stepIndex);
          break;

        case 'completed':
          setStatus('completed');
          addLog('success', '✓ Execution completed successfully');
          break;

        case 'error':
          setStatus('failed');
          addLog('error', `✗ Execution failed: ${event.message || 'Unknown error'}`);
          break;
      }
    });

    return unsubscribe;
  }, [executionId, addLog]);

  // Helper to add bridge API logs
  const logBridgeCall = useCallback((action: string, path?: string) => {
    addLog('command', `📡 Bridge API: ${action}${path ? ` → ${path}` : ''}`);
  }, [addLog]);

  const logBridgeResponse = useCallback((success: boolean, message: string) => {
    addLog(success ? 'output' : 'error', `   └─ ${message}`);
  }, [addLog]);

  return {
    logs,
    currentStep,
    totalSteps,
    status,
    setTotalSteps,
    addLog,
    clearLogs,
    logBridgeCall,
    logBridgeResponse
  };
}

export default useExecutionLogs;
