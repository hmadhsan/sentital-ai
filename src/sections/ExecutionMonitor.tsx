/**
 * Execution Monitor Section
 * 
 * Live progress tracking of plan execution.
 * Shows current step, status, and results.
 */

import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  FileText,
  Shield,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import type { Execution, ExecutionStatus, StepStatus, PlanStep } from '@/types';
import { executorService } from '@/services/executorService';
import { AgentTerminal } from '@/components/AgentTerminal';
import { useExecutionLogs } from '@/hooks/useExecutionLogs';


export function ExecutionMonitor() {
  const {
    currentTask,
    currentPlan,
    currentExecution,
    setView,
    setCurrentExecution,
    cancelExecution
  } = useAppStore();

  const [execution, setExecution] = useState<Execution | null>(currentExecution);

  // Real-time execution logs for the terminal
  const {
    logs,
    currentStep,
    status: logStatus,
    setTotalSteps,
    addLog
  } = useExecutionLogs(currentExecution?.id);

  // Set total steps when plan is available
  useEffect(() => {
    if (currentPlan) {
      setTotalSteps(currentPlan.steps.length);
    }
  }, [currentPlan, setTotalSteps]);

  // Subscribe to execution updates
  useEffect(() => {
    if (!currentExecution) return;

    const unsubscribe = executorService.onEvent((event) => {
      if (event.executionId === currentExecution.id) {
        // Refresh execution data
        const updated = executorService.getExecution(currentExecution.id);
        if (updated) {
          setExecution(updated);
          setCurrentExecution(updated);
        }
      }
    });

    return unsubscribe;
  }, [currentExecution, setCurrentExecution]);

  // Also update when currentExecution changes from store
  useEffect(() => {
    setExecution(currentExecution);
    if (currentExecution) {
      addLog('info', `📋 Monitoring execution: ${currentExecution.id.substring(0, 8)}...`);
    }
  }, [currentExecution, addLog]);

  if (!currentTask || !currentPlan || !execution) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">No execution to monitor.</p>
        <Button onClick={() => setView('input')} className="mt-4">
          Start New Task
        </Button>
      </div>
    );
  }

  const completedSteps = execution.stepResults.filter(
    s => s.status === 'completed'
  ).length;
  const progress = (completedSteps / execution.stepResults.length) * 100;

  const handleBack = () => {
    setView('input');
  };

  const handleViewAudit = () => {
    setView('audit');
  };

  const isComplete = execution.status === 'completed' || execution.status === 'failed' || execution.status === 'cancelled';
  const isSuccess = execution.status === 'completed';

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={handleBack}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          New Task
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Execution Monitor</h1>
          <p className="text-slate-500">Live progress of your task</p>
        </div>
      </div>

      {/* Status Card */}
      <Card className={`border-l-4 ${getStatusBorderClass(execution.status)}`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <StatusIcon status={execution.status} />
              <div>
                <CardTitle className="text-lg">
                  {getStatusText(execution.status)}
                </CardTitle>
                <CardDescription>
                  {execution.status === 'running' && 'Executing plan steps...'}
                  {execution.status === 'completed' && 'All steps completed successfully'}
                  {execution.status === 'failed' && 'Execution failed'}
                  {execution.status === 'cancelled' && 'Execution was cancelled'}
                  {execution.status === 'pending' && 'Waiting to start...'}
                </CardDescription>
              </div>
            </div>
            <Badge variant={getStatusBadgeVariant(execution.status)}>
              {execution.status.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Progress</span>
              <span className="font-medium">{completedSteps} of {execution.stepResults.length} steps</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Agent Terminal - Real-time execution logs */}
      <AgentTerminal
        logs={logs}
        currentStep={currentStep}
        totalSteps={currentPlan.steps.length}
        status={logStatus}
        onCancel={execution.status === 'running' ? () => cancelExecution(execution.id) : undefined}
      />

      {/* Task Summary */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-600">Original Task</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-900">{currentTask.description}</p>
        </CardContent>
      </Card>

      {/* Steps */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Execution Steps</CardTitle>
          <CardDescription>Step-by-step execution with live status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {currentPlan.steps.map((step: PlanStep, index: number) => {
              const stepResult = execution.stepResults[index];
              return (
                <StepItem
                  key={step.id}
                  index={index + 1}
                  description={step.description}
                  action={step.action}
                  status={stepResult?.status || 'pending'}
                  result={stepResult?.result}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Results (if complete) */}
      {isComplete && (
        <Card className={`border-slate-200 ${isSuccess ? 'bg-green-50/50' : 'bg-red-50/50'}`}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              {isSuccess ? (
                <>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  Execution Complete
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-500" />
                  Execution Failed
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isSuccess ? (
              <div className="space-y-3">
                <p className="text-slate-700">
                  All steps completed successfully. The task has been finished.
                </p>
                <div className="bg-white p-4 rounded-lg border border-slate-200">
                  <p className="text-sm font-medium text-slate-600 mb-2">Summary</p>
                  <ul className="text-sm text-slate-700 space-y-1">
                    <li>• Task completed in {getDuration(execution)}</li>
                    <li>• {execution.stepResults.length} steps executed</li>
                    <li>• All capabilities verified and enforced</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-slate-700">
                  The execution encountered an error and could not complete.
                </p>
                {execution.error && (
                  <div className="bg-red-100 p-4 rounded-lg border border-red-200">
                    <p className="text-sm font-medium text-red-800 mb-1">Error</p>
                    <p className="text-sm text-red-700">{execution.error}</p>
                    {(execution.error.includes('fetch') || execution.error.includes('Bridge')) && (
                      <p className="text-xs text-red-600 mt-2">
                        Make sure the Bridge server is running (e.g. <code className="bg-red-200/50 px-1 rounded">node server/server.js</code> on port 3001) for file and mail actions.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Security Notice */}
      <Card className="border-slate-200 bg-slate-50/50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-green-500 mt-0.5" />
            <div>
              <p className="font-medium text-slate-900">Security Verified</p>
              <p className="text-sm text-slate-600">
                Every step was verified against granted capabilities.
                All actions have been logged to the audit trail.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          New Task
        </Button>
        <Button variant="outline" onClick={handleViewAudit}>
          <FileText className="w-4 h-4 mr-2" />
          View Audit Log
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function StepItem({
  index,
  description,
  action,
  status,
  result
}: {
  index: number;
  description: string;
  action: string;
  status: StepStatus;
  result?: { success?: boolean; error?: string; output?: unknown };
}) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${getStepStyle(status)}`}>
      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium shrink-0 ${status === 'completed' ? 'bg-green-500 text-white' :
        status === 'running' ? 'bg-blue-500 text-white' :
          status === 'failed' ? 'bg-red-500 text-white' :
            status === 'blocked' ? 'bg-amber-500 text-white' :
              'bg-slate-200 text-slate-600'
        }`}>
        {status === 'completed' ? <CheckCircle className="w-4 h-4" /> :
          status === 'running' ? <Loader2 className="w-4 h-4 animate-spin" /> :
            status === 'failed' ? <XCircle className="w-4 h-4" /> :
              status === 'blocked' ? <AlertTriangle className="w-4 h-4" /> :
                index}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900">{description}</p>
        <p className="text-xs text-slate-500">{formatAction(action)}</p>

        {status === 'failed' && result?.error && (
          <p className="text-xs text-red-600 mt-1">{result.error}</p>
        )}

        {status === 'blocked' && (
          <p className="text-xs text-amber-600 mt-1">
            Blocked: Missing capability
          </p>
        )}

        {status === 'completed' && result && result.output !== undefined && (
          <div className="mt-2 p-2 bg-white/50 rounded text-xs text-slate-600 font-mono overflow-hidden">
            <>{formatOutput(result.output)}</>
          </div>
        )}
      </div>
      <Badge variant="outline" className={getStatusColor(status)}>
        {status}
      </Badge>
    </div>
  );
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getStatusBorderClass(status: ExecutionStatus): string {
  switch (status) {
    case 'completed': return 'border-l-green-400';
    case 'running': return 'border-l-blue-400';
    case 'failed': return 'border-l-red-400';
    case 'cancelled': return 'border-l-slate-400';
    case 'blocked': return 'border-l-amber-400';
    default: return 'border-l-slate-400';
  }
}

function getStatusText(status: ExecutionStatus): string {
  switch (status) {
    case 'completed': return 'Execution Complete';
    case 'running': return 'Execution in Progress';
    case 'failed': return 'Execution Failed';
    case 'cancelled': return 'Execution Cancelled';
    case 'blocked': return 'Execution Blocked';
    case 'pending': return 'Waiting to Start';
    case 'paused': return 'Execution Paused';
    default: return 'Unknown Status';
  }
}

function getStatusBadgeVariant(status: ExecutionStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'completed': return 'default';
    case 'running': return 'secondary';
    case 'failed': return 'destructive';
    case 'blocked': return 'outline';
    default: return 'outline';
  }
}

function StatusIcon({ status }: { status: ExecutionStatus }) {
  const className = "w-8 h-8";
  switch (status) {
    case 'completed':
      return <CheckCircle className={`${className} text-green-500`} />;
    case 'running':
      return <Loader2 className={`${className} text-blue-500 animate-spin`} />;
    case 'failed':
      return <XCircle className={`${className} text-red-500`} />;
    case 'cancelled':
      return <XCircle className={`${className} text-slate-500`} />;
    case 'blocked':
      return <AlertTriangle className={`${className} text-amber-500`} />;
    default:
      return <Clock className={`${className} text-slate-400`} />;
  }
}

function getStepStyle(status: StepStatus): string {
  switch (status) {
    case 'completed': return 'bg-green-50 border-green-200';
    case 'running': return 'bg-blue-50 border-blue-200';
    case 'failed': return 'bg-red-50 border-red-200';
    case 'blocked': return 'bg-amber-50 border-amber-200';
    case 'skipped': return 'bg-slate-50 border-slate-200 opacity-50';
    default: return 'bg-white border-slate-200';
  }
}

function getStatusColor(status: StepStatus): string {
  switch (status) {
    case 'completed': return 'text-green-600 bg-green-50';
    case 'running': return 'text-blue-600 bg-blue-50';
    case 'failed': return 'text-red-600 bg-red-50';
    case 'blocked': return 'text-amber-600 bg-amber-50';
    case 'skipped': return 'text-slate-600 bg-slate-50';
    default: return 'text-slate-600 bg-slate-50';
  }
}

function formatAction(action: string): string {
  const actionNames: Record<string, string> = {
    'fs.read': 'Read file',
    'fs.write': 'Write file',
    'fs.delete': 'Delete file',
    'fs.list': 'List directory',
    'browser.visit': 'Visit website',
    'browser.fill': 'Fill form',
    'browser.click': 'Click element',
    'browser.screenshot': 'Take screenshot',
    'email.send': 'Send email',
    'email.read': 'Read email',
    'comm.mailto': 'Open email client',
    'text.summarize': 'Summarize text',
    'text.extract': 'Extract text',
    'api.get': 'API GET request',
    'api.post': 'API POST request',
  };
  return actionNames[action] || action;
}

function formatOutput(output: unknown): string {
  if (typeof output === 'string') {
    return output.length > 100 ? output.substring(0, 100) + '...' : output;
  }
  if (typeof output === 'object' && output !== null) {
    const str = JSON.stringify(output, null, 2);
    return str.length > 100 ? str.substring(0, 100) + '...' : str;
  }
  return String(output);
}

function getDuration(execution: Execution): string {
  if (!execution.completedAt) return 'N/A';
  const duration = execution.completedAt.getTime() - execution.startedAt.getTime();
  const seconds = Math.floor(duration / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}
