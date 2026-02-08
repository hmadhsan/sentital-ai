/**
 * Agent Confidence Meter
 * 
 * Shows confidence level per task based on:
 * - Planner ambiguity
 * - Capability gaps
 * - Execution uncertainty
 * 
 * This makes the agent feel responsible, adult, and professional.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  TrendingDown,
  Minus,
  Brain,
  Shield,
  Zap
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { useMemo } from 'react';

type ConfidenceLevel = 'high' | 'medium' | 'low';

interface ConfidenceFactors {
  plannerClarity: number;
  capabilityCoverage: number;
  executionHistory: number;
  overall: number;
  level: ConfidenceLevel;
  reasons: string[];
}

export function ConfidenceMeter() {
  const { currentPlan, currentTask, executions } = useAppStore();

  const confidence = useMemo<ConfidenceFactors>(() => {
    if (!currentPlan) {
      return {
        plannerClarity: 0,
        capabilityCoverage: 0,
        executionHistory: 0,
        overall: 0,
        level: 'low',
        reasons: ['No plan generated yet']
      };
    }

    const reasons: string[] = [];

    // Factor 1: Planner clarity (based on step count and ambiguity)
    const stepCount = currentPlan.steps.length;
    let plannerClarity = 100;
    if (stepCount > 5) {
      plannerClarity -= (stepCount - 5) * 10;
      reasons.push('Complex plan with multiple steps');
    }
    if (currentPlan.riskAssessment.level === 'high' || currentPlan.riskAssessment.level === 'critical') {
      plannerClarity -= 20;
      reasons.push('High-risk operations detected');
    }
    plannerClarity = Math.max(0, plannerClarity);

    // Factor 2: Capability coverage
    const allCapabilitiesExist = currentPlan.requiredCapabilities.every(cap => 
      cap.actions.length > 0
    );
    const capabilityCoverage = allCapabilitiesExist ? 100 : 50;
    if (!allCapabilitiesExist) {
      reasons.push('Some capabilities may have limitations');
    }

    // Factor 3: Execution history (simulated based on past executions)
    const relevantExecutions = executions.filter(e => 
      e.status === 'completed'
    ).length;
    const executionHistory = Math.min(100, 50 + relevantExecutions * 10);

    // Calculate overall
    const overall = Math.round((plannerClarity + capabilityCoverage + executionHistory) / 3);

    // Determine level
    let level: ConfidenceLevel = 'low';
    if (overall >= 80) level = 'high';
    else if (overall >= 50) level = 'medium';

    if (level === 'high' && reasons.length === 0) {
      reasons.push('All systems nominal');
    }

    return {
      plannerClarity,
      capabilityCoverage,
      executionHistory,
      overall,
      level,
      reasons
    };
  }, [currentPlan, executions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">Agent Confidence</h2>
        <p className="text-slate-500 max-w-lg mx-auto">
          Real-time assessment of task feasibility and risk.
        </p>
      </div>

      {/* Main Confidence Display */}
      <Card className={`border-l-4 ${
        confidence.level === 'high' ? 'border-l-green-500' :
        confidence.level === 'medium' ? 'border-l-yellow-500' :
        'border-l-red-500'
      }`}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                confidence.level === 'high' ? 'bg-green-100' :
                confidence.level === 'medium' ? 'bg-yellow-100' :
                'bg-red-100'
              }`}>
                {confidence.level === 'high' ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                ) : confidence.level === 'medium' ? (
                  <AlertCircle className="w-6 h-6 text-yellow-600" />
                ) : (
                  <HelpCircle className="w-6 h-6 text-red-600" />
                )}
              </div>
              <div>
                <p className="text-sm text-slate-500">Overall Confidence</p>
                <p className="text-3xl font-bold text-slate-900">{confidence.overall}%</p>
              </div>
            </div>
            <ConfidenceBadge level={confidence.level} />
          </div>

          <Progress 
            value={confidence.overall} 
            className={`h-3 ${
              confidence.level === 'high' ? 'bg-green-100' :
              confidence.level === 'medium' ? 'bg-yellow-100' :
              'bg-red-100'
            }`}
          />

          {confidence.level !== 'high' && (
            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
              <p className="text-sm font-medium text-slate-700 mb-2">Factors affecting confidence:</p>
              <ul className="space-y-1">
                {confidence.reasons.map((reason, i) => (
                  <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                    <TrendingDown className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Factor Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FactorCard
          label="Planner Clarity"
          value={confidence.plannerClarity}
          icon={Brain}
          description="How well the task is understood"
        />
        <FactorCard
          label="Capability Coverage"
          value={confidence.capabilityCoverage}
          icon={Shield}
          description="Availability of required permissions"
        />
        <FactorCard
          label="Execution History"
          value={confidence.executionHistory}
          icon={Zap}
          description="Past success with similar tasks"
        />
      </div>

      {/* Confidence Levels Explained */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-slate-600">Confidence Levels</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <ConfidenceLevelRow
              level="high"
              range="80-100%"
              description="Task is well-understood and all capabilities are available. Proceed with confidence."
              action="Execute with standard monitoring"
            />
            <ConfidenceLevelRow
              level="medium"
              range="50-79%"
              description="Some uncertainty exists. Review the plan carefully before proceeding."
              action="Requires confirmation"
            />
            <ConfidenceLevelRow
              level="low"
              range="0-49%"
              description="Significant gaps or ambiguity detected. Manual intervention recommended."
              action="Requires detailed review"
            />
          </div>
        </CardContent>
      </Card>

      {/* Task Context */}
      {currentTask && (
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                <Minus className="w-4 h-4 text-slate-600" />
              </div>
              <div>
                <p className="font-medium text-slate-900">Current Task</p>
                <p className="text-sm text-slate-600 mt-1">{currentTask.description}</p>
                {currentPlan && (
                  <p className="text-xs text-slate-500 mt-2">
                    {currentPlan.steps.length} steps • {currentPlan.requiredCapabilities.length} capabilities required
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const configs = {
    high: { className: 'bg-green-100 text-green-700 border-green-200', label: 'High Confidence' },
    medium: { className: 'bg-yellow-100 text-yellow-700 border-yellow-200', label: 'Medium Confidence' },
    low: { className: 'bg-red-100 text-red-700 border-red-200', label: 'Low Confidence' },
  };

  const config = configs[level];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}

function FactorCard({ 
  label, 
  value, 
  icon: Icon, 
  description 
}: { 
  label: string; 
  value: number; 
  icon: React.ElementType;
  description: string;
}) {
  const getColor = (v: number) => {
    if (v >= 80) return 'text-green-600';
    if (v >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-500">{label}</span>
        </div>
        <p className={`text-2xl font-bold ${getColor(value)}`}>{value}%</p>
        <p className="text-xs text-slate-400 mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}

function ConfidenceLevelRow({ 
  level, 
  range, 
  description, 
  action 
}: { 
  level: ConfidenceLevel;
  range: string;
  description: string;
  action: string;
}) {
  const colors = {
    high: 'bg-green-500',
    medium: 'bg-yellow-500',
    low: 'bg-red-500',
  };

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors">
      <div className={`w-3 h-3 rounded-full ${colors[level]} mt-1.5 shrink-0`} />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900 capitalize">{level}</span>
          <span className="text-xs text-slate-400">{range}</span>
        </div>
        <p className="text-sm text-slate-600 mt-1">{description}</p>
        <p className="text-xs text-slate-400 mt-1">Action: {action}</p>
      </div>
    </div>
  );
}
