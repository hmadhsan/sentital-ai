import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  Terminal,
  Play,
  Pause,
  Square,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types for execution logs
export interface ExecutionLog {
  id: string;
  timestamp: Date;
  type: 'info' | 'success' | 'error' | 'warning' | 'command' | 'output';
  message: string;
  stepIndex?: number;
}

interface AgentTerminalProps {
  logs: ExecutionLog[];
  currentStep?: number;
  totalSteps?: number;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
}

const LogIcon = ({ type }: { type: ExecutionLog['type'] }) => {
  switch (type) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case 'error':
      return <XCircle className="h-4 w-4 text-red-500" />;
    case 'warning':
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    case 'command':
      return <Terminal className="h-4 w-4 text-blue-500" />;
    case 'output':
      return <ChevronDown className="h-4 w-4 text-gray-400" />;
    default:
      return <div className="h-4 w-4 rounded-full bg-gray-400" />;
  }
};

const getLogColor = (type: ExecutionLog['type']) => {
  switch (type) {
    case 'success':
      return 'text-green-400';
    case 'error':
      return 'text-red-400';
    case 'warning':
      return 'text-yellow-400';
    case 'command':
      return 'text-blue-400 font-mono';
    case 'output':
      return 'text-gray-300 font-mono text-sm';
    default:
      return 'text-gray-300';
  }
};

export function AgentTerminal({
  logs,
  currentStep = 0,
  totalSteps = 0,
  status,
  onPause,
  onResume,
  onCancel
}: AgentTerminalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expanded, setExpanded] = useState(true);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const progress = totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0;

  const statusBadge = {
    idle: { label: 'Idle', variant: 'secondary' as const },
    running: { label: 'Running', variant: 'default' as const },
    paused: { label: 'Paused', variant: 'outline' as const },
    completed: { label: 'Completed', variant: 'default' as const },
    failed: { label: 'Failed', variant: 'destructive' as const }
  };

  return (
    <Card className="bg-gray-900 border-gray-700 overflow-hidden">
      <CardHeader className="py-3 px-4 flex flex-row items-center justify-between bg-gray-800/50">
        <div className="flex items-center gap-3">
          <Terminal className="h-5 w-5 text-green-500" />
          <CardTitle className="text-sm font-medium text-white">
            Agent Terminal
          </CardTitle>
          <Badge
            variant={statusBadge[status].variant}
            className={cn(
              status === 'running' && 'animate-pulse',
              status === 'completed' && 'bg-green-600'
            )}
          >
            {status === 'running' && (
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            )}
            {statusBadge[status].label}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Control buttons */}
          {status === 'running' && onPause && (
            <Button size="sm" variant="ghost" onClick={onPause}>
              <Pause className="h-4 w-4" />
            </Button>
          )}
          {status === 'paused' && onResume && (
            <Button size="sm" variant="ghost" onClick={onResume}>
              <Play className="h-4 w-4" />
            </Button>
          )}
          {(status === 'running' || status === 'paused') && onCancel && (
            <Button size="sm" variant="ghost" onClick={onCancel}>
              <Square className="h-4 w-4 text-red-400" />
            </Button>
          )}

          {/* Expand/Collapse */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="p-0">
          {/* Progress bar */}
          {totalSteps > 0 && (
            <div className="px-4 py-2 border-b border-gray-700">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Step {currentStep} of {totalSteps}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-1" />
            </div>
          )}

          {/* Terminal output */}
          <ScrollArea
            className="h-64 bg-gray-950"
            ref={scrollRef}
          >
            <div className="p-4 font-mono text-sm space-y-1">
              {logs.length === 0 ? (
                <div className="text-gray-500 text-center py-8">
                  Waiting for agent to start...
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-2 hover:bg-gray-800/50 px-2 py-1 rounded"
                  >
                    <span className="text-gray-600 text-xs shrink-0 w-20">
                      {log.timestamp.toLocaleTimeString()}
                    </span>
                    <LogIcon type={log.type} />
                    <span className={cn('flex-1', getLogColor(log.type))}>
                      {log.message}
                    </span>
                  </div>
                ))
              )}

              {/* Blinking cursor when running */}
              {status === 'running' && (
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className="text-gray-600 text-xs w-20">
                    {new Date().toLocaleTimeString()}
                  </span>
                  <span className="animate-pulse text-green-500">▌</span>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Auto-scroll toggle */}
          <div className="px-4 py-2 bg-gray-800/30 border-t border-gray-700 flex justify-between items-center">
            <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-gray-600"
              />
              Auto-scroll
            </label>
            <span className="text-xs text-gray-500">
              {logs.length} log entries
            </span>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default AgentTerminal;
