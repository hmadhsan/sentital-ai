/**
 * Plan Review Section
 *
 * Light approval UX: smart defaults, one-click run for low risk,
 * compact duration, minimal friction.
 */

import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Shield,
  FileText,
  Globe,
  Mail,
  Trash2,
  AlertTriangle,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Lock,
  ChevronDown,
  Zap
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Capability, RiskLevel, PlanStep } from '@/types';
import { getRiskColor, getRiskBadgeVariant } from '@/services/capabilitySystem';

type DurationOption = 'once' | '1hour' | '1day';

const DURATION_OPTIONS: { value: DurationOption; label: string }[] = [
  { value: 'once', label: 'This run only' },
  { value: '1hour', label: '1 hour' },
  { value: '1day', label: '1 day' },
];

/** Default duration by risk: low = one run, higher = 1 hour unless user changes */
function defaultDurationForRisk(risk: RiskLevel): DurationOption {
  if (risk === 'low') return 'once';
  return '1hour';
}

const CAPABILITY_ICONS: Record<string, React.ElementType> = {
  FileText,
  FilePlus: FileText,
  Trash2,
  Globe,
  LayoutDashboard: Globe,
  Mail,
  Text: FileText,
  Cloud: Globe,
  'comm.mailto': Mail,
};

export function PlanReview() {
  const {
    currentTask,
    currentPlan,
    grantCapabilities,
    executePlan,
    isLoading,
    setView
  } = useAppStore();

  const [approvedCapabilities, setApprovedCapabilities] = useState<Set<string>>(new Set());
  const [approvalDuration, setApprovalDuration] = useState<DurationOption>('1hour');
  const [understandChecked, setUnderstandChecked] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);

  // Smart defaults: pre-approve all required capabilities and set duration by risk
  useEffect(() => {
    if (!currentPlan) return;
    const allIds = new Set(currentPlan.requiredCapabilities.map((c: Capability) => c.id));
    setApprovedCapabilities(allIds);
    setApprovalDuration(defaultDurationForRisk(currentPlan.riskAssessment.level));
  }, [currentPlan?.id]);

  const isLowRisk = currentPlan?.riskAssessment.level === 'low';
  const requireExplicitConfirm = !isLowRisk; // Only medium/high need the extra checkbox

  if (!currentTask || !currentPlan) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">No plan to review. Please create a task first.</p>
        <Button onClick={() => setView('input')} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  const handleCapabilityToggle = (capId: string) => {
    const newApproved = new Set(approvedCapabilities);
    if (newApproved.has(capId)) {
      newApproved.delete(capId);
    } else {
      newApproved.add(capId);
    }
    setApprovedCapabilities(newApproved);
  };

  const handleApproveAll = () => {
    const allIds = currentPlan.requiredCapabilities.map((c: Capability) => c.id);
    setApprovedCapabilities(new Set(allIds));
  };

  const handleDenyAll = () => {
    setApprovedCapabilities(new Set());
  };

  const handleApprove = async () => {
    const capsToGrant = currentPlan.requiredCapabilities.filter(
      (c: Capability) => approvedCapabilities.has(c.id)
    );

    // Grant capabilities
    grantCapabilities(capsToGrant, approvalDuration);

    // Execute the plan
    await executePlan(currentPlan, currentTask);

    // Navigate to monitor
    setView('monitor');
  };

  const handleBack = () => {
    setView('input');
  };

  const allApproved = approvedCapabilities.size === currentPlan.requiredCapabilities.length;
  const canApprove =
    approvedCapabilities.size > 0 &&
    (requireExplicitConfirm ? understandChecked && allApproved : allApproved);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={handleBack}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Review Plan</h1>
          <p className="text-slate-500">The agent is requesting permissions</p>
        </div>
      </div>

      {/* Task Summary */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-600">Your Request</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-900">{currentTask.description}</p>
        </CardContent>
      </Card>

      {/* Risk Assessment */}
      <Card className={`border-l-4 ${getRiskBorderClass(currentPlan.riskAssessment.level)}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-slate-600">Risk Assessment</CardTitle>
            <Badge variant={getRiskBadgeVariant(currentPlan.riskAssessment.level)}>
              {currentPlan.riskAssessment.level.toUpperCase()} RISK
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-700">{currentPlan.riskAssessment.reason}</p>

          {currentPlan.riskAssessment.factors.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Risk Factors:</p>
              <ul className="text-sm text-slate-600 space-y-1">
                {currentPlan.riskAssessment.factors.map((factor: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5" />
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {currentPlan.riskAssessment.mitigations.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Security Mitigations:</p>
              <ul className="text-sm text-slate-600 space-y-1">
                {currentPlan.riskAssessment.mitigations.map((mitigation: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <Shield className="w-4 h-4 text-green-500 mt-0.5" />
                    {mitigation}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plan Steps */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Execution Plan</CardTitle>
          <CardDescription>{currentPlan.explanation}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {currentPlan.steps.map((step: PlanStep, index: number) => (
              <div
                key={step.id}
                className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
              >
                <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-medium shrink-0">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{step.description}</p>
                  <p className="text-xs text-slate-500">{formatAction(step.action)}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Permissions summary + compact duration + primary action */}
      <Card className="border-slate-200">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Lock className="w-5 h-5 text-slate-500 shrink-0" />
              <span className="text-sm font-medium text-slate-700">
                {currentPlan.requiredCapabilities.length} permission{currentPlan.requiredCapabilities.length !== 1 ? 's' : ''} for this task
              </span>
              <div className="flex gap-1.5 flex-wrap">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setApprovalDuration(opt.value)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      approvalDuration === opt.value
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleApproveAll}>
                All
              </Button>
              <Button variant="outline" size="sm" onClick={handleDenyAll}>
                None
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Collapsible open={permissionsOpen} onOpenChange={setPermissionsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between text-slate-600">
                {permissionsOpen ? 'Hide permission details' : 'Show permission details'}
                <ChevronDown className={`w-4 h-4 transition-transform ${permissionsOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pt-2">
              {currentPlan.requiredCapabilities.map((cap: Capability) => (
                <CapabilityItem
                  key={cap.id}
                  capability={cap}
                  approved={approvedCapabilities.has(cap.id)}
                  onToggle={() => handleCapabilityToggle(cap.id)}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>

          {requireExplicitConfirm && (
            <Alert className="bg-slate-50 border-slate-200">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="understand"
                  checked={understandChecked}
                  onCheckedChange={(c) => setUnderstandChecked(c as boolean)}
                />
                <div>
                  <Label htmlFor="understand" className="text-sm font-medium text-slate-900">
                    I approve these permissions
                  </Label>
                  <AlertDescription className="text-xs mt-1">
                    Actions are logged and auditable.
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          )}

          {!requireExplicitConfirm && (
            <p className="text-xs text-slate-500">
              By running, you grant the permissions above for <strong>{approvalDuration === 'once' ? 'this run only' : approvalDuration === '1hour' ? '1 hour' : '1 day'}</strong>. You can revoke anytime from Audit.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Primary action: one-click Approve & Run */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
        <Button variant="outline" onClick={handleBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <Button
          onClick={handleApprove}
          disabled={!canApprove || isLoading}
          className="gap-2 bg-slate-900 hover:bg-slate-800"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Running...
            </>
          ) : (
            <>
              {isLowRisk ? <Zap className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
              {isLowRisk ? 'Run' : 'Approve & run'}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function CapabilityItem({
  capability,
  approved,
  onToggle
}: {
  capability: Capability;
  approved: boolean;
  onToggle: () => void;
}) {
  const Icon = CAPABILITY_ICONS[capability.metadata.icon || ''] || FileText;
  const riskClass = getRiskColor(capability.metadata.riskLevel);

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${approved ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200'
        }`}
    >
      <Checkbox
        checked={approved}
        onCheckedChange={onToggle}
        className="mt-1"
      />
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <Icon className="w-4 h-4 text-slate-500" />
          <span className="font-medium text-slate-900">{capability.metadata.name}</span>
          <Badge variant="outline" className={`text-xs ${riskClass}`}>
            {capability.metadata.riskLevel}
          </Badge>
        </div>
        <p className="text-sm text-slate-600">{capability.metadata.description}</p>
        <p className="text-xs text-slate-400 mt-1">
          Resource: {capability.resource}
        </p>
        {capability.constraints.requireApproval && (
          <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Always requires approval
          </p>
        )}
      </div>
    </div>
  );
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

function getRiskBorderClass(risk: RiskLevel): string {
  switch (risk) {
    case 'low': return 'border-l-green-400';
    case 'medium': return 'border-l-yellow-400';
    case 'high': return 'border-l-orange-400';
    case 'critical': return 'border-l-red-400';
    default: return 'border-l-slate-400';
  }
}
