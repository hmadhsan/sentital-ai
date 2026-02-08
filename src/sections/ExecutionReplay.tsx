/**
 * Execution Replay Timeline
 * 
 * Step-by-step execution playback with pause, replay, and inspect.
 * Nothing happens invisibly.
 */

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  FileText
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useAppStore } from '@/store/appStore';
import type { Execution, StepResult } from '@/types';

export function ExecutionReplay() {
  const { executions, currentExecution } = useAppStore();
  const [selectedExecution] = useState<Execution | null>(currentExecution);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const playbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const execution = selectedExecution || executions[0];

  if (!execution) {
    return (
      <div className="text-center py-12">
        <Clock className="w-12 h-12 mx-auto text-slate-300 mb-4" />
        <p className="text-slate-500">No executions to replay yet.</p>
        <p className="text-sm text-slate-400">Run a task to see the replay.</p>
      </div>
    );
  }

  const stepResults = execution.stepResults;
  const progress = ((currentStepIndex + 1) / stepResults.length) * 100;

  const handlePlay = () => {
    if (currentStepIndex >= stepResults.length - 1) {
      setCurrentStepIndex(0);
    }
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
    if (playbackRef.current) {
      clearTimeout(playbackRef.current);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
    if (playbackRef.current) {
      clearTimeout(playbackRef.current);
    }
  };

  const handleStepForward = () => {
    if (currentStepIndex < stepResults.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const handleStepBackward = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  // Auto-play effect
  useEffect(() => {
    if (isPlaying) {
      if (currentStepIndex >= stepResults.length - 1) {
        setIsPlaying(false);
        return;
      }

      playbackRef.current = setTimeout(() => {
        setCurrentStepIndex(prev => prev + 1);
      }, 1500 / playbackSpeed);
    }

    return () => {
      if (playbackRef.current) {
        clearTimeout(playbackRef.current);
      }
    };
  }, [isPlaying, currentStepIndex, stepResults.length, playbackSpeed]);

  const currentStep = stepResults[currentStepIndex];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">Execution Replay</h2>
        <p className="text-slate-500 max-w-lg mx-auto">
          Step through every action. Nothing happens invisibly.
        </p>
      </div>

      {/* Playback Controls */}
      <Card className="border-slate-200">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleReset}
                disabled={currentStepIndex === 0 && !isPlaying}
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleStepBackward}
                disabled={currentStepIndex === 0}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant={isPlaying ? "secondary" : "default"}
                size="icon"
                onClick={isPlaying ? handlePause : handlePlay}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleStepForward}
                disabled={currentStepIndex >= stepResults.length - 1}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Speed:</span>
              {[0.5, 1, 2].map((speed) => (
                <Badge
                  key={speed}
                  variant={playbackSpeed === speed ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setPlaybackSpeed(speed)}
                >
                  {speed}x
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Progress</span>
              <span className="font-medium">
                Step {currentStepIndex + 1} of {stepResults.length}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Current Step Detail */}
      <Card className="border-slate-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Current Step</CardTitle>
              <CardDescription>
                {currentStep?.startedAt ?
                  `Started at ${new Date(currentStep.startedAt).toLocaleTimeString()}` :
                  'Pending execution'}
              </CardDescription>
            </div>
            <StepStatusBadge status={currentStep?.status || 'pending'} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentStep?.result && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <InfoCard
                  label="Capability Used"
                  value={currentStep.stepId}
                  icon={Shield}
                />
                <InfoCard
                  label="Execution Time"
                  value={`${currentStep.result.executionTime}ms`}
                  icon={Clock}
                />
              </div>

              {currentStep.result.output && (
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-2">Output</p>
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-sm overflow-auto max-h-48">
                    <pre>{JSON.stringify(currentStep.result.output, null, 2)}</pre>
                  </div>
                </div>
              )}

              {currentStep.result.error && (
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-2">Error</p>
                  <div className="bg-red-50 text-red-700 p-4 rounded-lg font-mono text-sm">
                    {currentStep.result.error}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-slate-600">Execution Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200" />

            <div className="space-y-4">
              {stepResults.map((step, index) => (
                <TimelineItem
                  key={step.stepId}
                  step={step}
                  index={index}
                  isActive={index === currentStepIndex}
                  isFuture={index > currentStepIndex}
                  onClick={() => setCurrentStepIndex(index)}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Execution Summary */}
      <Card className="bg-slate-50 border-slate-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-900">Execution Summary</p>
              <p className="text-sm text-slate-600">
                {stepResults.filter(s => s.status === 'completed').length} of {stepResults.length} steps completed
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-900">
                {execution.completedAt
                  ? `${Math.round((new Date(execution.completedAt).getTime() - new Date(execution.startedAt).getTime()) / 1000)}s`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500">Total Duration</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StepStatusBadge({ status }: { status: string }) {
  const configs: Record<string, { icon: React.ElementType; className: string; label: string }> = {
    completed: { icon: CheckCircle, className: 'bg-green-100 text-green-700', label: 'Completed' },
    failed: { icon: XCircle, className: 'bg-red-100 text-red-700', label: 'Failed' },
    running: { icon: Play, className: 'bg-blue-100 text-blue-700', label: 'Running' },
    pending: { icon: Clock, className: 'bg-slate-100 text-slate-600', label: 'Pending' },
    blocked: { icon: Shield, className: 'bg-amber-100 text-amber-700', label: 'Blocked' },
  };

  const config = configs[status] || configs.pending;
  const Icon = config.icon;

  return (
    <Badge className={config.className}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  );
}

function InfoCard({
  label,
  value,
  icon: Icon
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) {
  return (
    <div className="bg-slate-50 p-3 rounded-lg">
      <div className="flex items-center gap-2 text-slate-500 mb-1">
        <Icon className="w-4 h-4" />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="font-mono text-sm text-slate-900 truncate">{value}</p>
    </div>
  );
}

function TimelineItem({
  step,
  index,
  isActive,
  isFuture,
  onClick
}: {
  step: StepResult;
  index: number;
  isActive: boolean;
  isFuture: boolean;
  onClick: () => void;
}) {
  return (
    <div
      className={`relative flex items-start gap-4 cursor-pointer transition-opacity ${isFuture ? 'opacity-40' : 'opacity-100'
        }`}
      onClick={onClick}
    >
      {/* Timeline dot */}
      <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${isActive ? 'bg-blue-500 text-white ring-4 ring-blue-100' :
          step.status === 'completed' ? 'bg-green-500 text-white' :
            step.status === 'failed' ? 'bg-red-500 text-white' :
              step.status === 'blocked' ? 'bg-amber-500 text-white' :
                'bg-slate-200 text-slate-600'
        }`}>
        {index + 1}
      </div>

      {/* Content */}
      <div className={`flex-1 p-3 rounded-lg transition-colors ${isActive ? 'bg-blue-50 border border-blue-200' : 'bg-slate-50'
        }`}>
        <div className="flex items-center justify-between">
          <span className="font-medium text-slate-900">Step {index + 1}</span>
          <StepStatusBadge status={step.status} />
        </div>
        {step.result && (
          <p className="text-xs text-slate-500 mt-1">
            {step.result.executionTime}ms • {step.result.success ? 'Success' : 'Failed'}
          </p>
        )}
      </div>
    </div>
  );
}
