/**
 * Policy-as-Code Preview
 * 
 * Shows effective permissions as both human-readable and machine-readable code.
 * Catnip for engineers, security teams, and enterprises.
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FileCode, 
  Copy, 
  Check, 
  Shield, 
  Lock,
  Unlock,
  AlertTriangle,
  Eye
} from 'lucide-react';
import { capabilityRegistry, capabilityEnforcer } from '@/services/capabilitySystem';

interface PolicyDocument {
  version: string;
  name: string;
  description: string;
  allow: PolicyRule[];
  deny: PolicyRule[];
  constraints: PolicyConstraints;
}

interface PolicyRule {
  action: string;
  resource: string;
  description?: string;
}

interface PolicyConstraints {
  maxExecutionTime: number;
  requireApprovalFor: string[];
  auditLevel: string;
}

export function PolicyAsCode() {
  const [copied, setCopied] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);

  const capabilities = capabilityRegistry.getAll();
  const grantedCapabilities = capabilityEnforcer.getGranted();

  // Generate policy document
  const policy: PolicyDocument = {
    version: '1.0',
    name: 'secure-agent-policy',
    description: 'Capability-based security policy for AI agent execution',
    allow: capabilities.map(cap => ({
      action: cap.type,
      resource: cap.resource,
      description: cap.metadata.description
    })),
    deny: [
      { action: 'shell.exec', resource: '*', description: 'Shell execution not implemented' },
      { action: 'fs.delete', resource: '/etc/*', description: 'System directories protected' },
      { action: 'fs.delete', resource: '/bin/*', description: 'System binaries protected' },
      { action: 'fs.delete', resource: '/usr/*', description: 'System directories protected' },
      { action: 'fs.read', resource: '/root/*', description: 'Root directory protected' },
      { action: 'network.raw', resource: '*', description: 'Raw network access not allowed' },
      { action: 'system.privilege', resource: '*', description: 'Privilege escalation not allowed' },
    ],
    constraints: {
      maxExecutionTime: 300,
      requireApprovalFor: capabilities
        .filter(c => c.constraints.requireApproval)
        .map(c => c.type),
      auditLevel: 'full'
    }
  };

  const yamlOutput = generateYAML(policy);
  const jsonOutput = JSON.stringify(policy, null, 2);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">Policy as Code</h2>
        <p className="text-slate-500 max-w-lg mx-auto">
          Machine-readable security policy. Review, version, and audit your agent's permissions.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Allowed Actions"
          value={policy.allow.length}
          icon={Unlock}
          color="green"
        />
        <StatCard
          label="Denied Actions"
          value={policy.deny.length}
          icon={Lock}
          color="red"
        />
        <StatCard
          label="Granted Now"
          value={grantedCapabilities.length}
          icon={Shield}
          color="blue"
        />
      </div>

      {/* Code View */}
      <Card className="border-slate-200">
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileCode className="w-5 h-5 text-slate-500" />
                Effective Policy
              </CardTitle>
              <CardDescription>
                Current security configuration
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExplanation(!showExplanation)}
              >
                <Eye className="w-4 h-4 mr-1" />
                {showExplanation ? 'Hide' : 'Show'} Explanation
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(yamlOutput)}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-1" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs defaultValue="yaml" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="yaml">YAML</TabsTrigger>
              <TabsTrigger value="json">JSON</TabsTrigger>
            </TabsList>
            
            <TabsContent value="yaml" className="mt-4">
              <div className="relative">
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-auto max-h-96 text-sm font-mono">
                  {yamlOutput}
                </pre>
              </div>
            </TabsContent>
            
            <TabsContent value="json" className="mt-4">
              <div className="relative">
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-auto max-h-96 text-sm font-mono">
                  {jsonOutput}
                </pre>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Human-Readable Explanation */}
      {showExplanation && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-slate-600">
              Human-Readable Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Allowed */}
            <div>
              <p className="text-sm font-medium text-green-700 mb-2 flex items-center gap-2">
                <Unlock className="w-4 h-4" />
                Allowed Actions ({policy.allow.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {policy.allow.map((rule, i) => (
                  <Badge 
                    key={i} 
                    variant="outline" 
                    className="bg-green-50 text-green-700 border-green-200"
                  >
                    {rule.action}: {rule.resource}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Denied */}
            <div>
              <p className="text-sm font-medium text-red-700 mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Denied Actions ({policy.deny.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {policy.deny.map((rule, i) => (
                  <Badge 
                    key={i} 
                    variant="outline" 
                    className="bg-red-50 text-red-700 border-red-200"
                  >
                    {rule.action}: {rule.resource}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Constraints */}
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Constraints
              </p>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Max execution time: {policy.constraints.maxExecutionTime}s</li>
                <li>• Audit level: {policy.constraints.auditLevel}</li>
                <li>• Requires approval for: {policy.constraints.requireApprovalFor.join(', ') || 'None'}</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security Invariants */}
      <Card className="bg-slate-900 text-white border-slate-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-lg">Security Invariants</p>
              <p className="text-slate-400 mt-1">
                These guarantees hold regardless of input, model behavior, or user actions.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>No action without explicit capability</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>All actions are logged and auditable</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>Capabilities are time-bounded and revocable</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>Planner has no access to execution environment</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ 
  label, 
  value, 
  icon: Icon, 
  color 
}: { 
  label: string; 
  value: number; 
  icon: React.ElementType;
  color: 'green' | 'red' | 'blue';
}) {
  const colors = {
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-blue-100 text-blue-700',
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colors[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function generateYAML(policy: PolicyDocument): string {
  const lines: string[] = [];
  lines.push(`# Secure Agent Policy`);
  lines.push(`# Generated: ${new Date().toISOString()}`);
  lines.push(`# This policy defines what the AI agent can and cannot do`);
  lines.push(`---`);
  lines.push(`version: "${policy.version}"`);
  lines.push(`name: ${policy.name}`);
  lines.push(`description: >`);
  lines.push(`  ${policy.description}`);
  lines.push(`allow:`);
  policy.allow.forEach(rule => {
    lines.push(`  - action: ${rule.action}`);
    lines.push(`    resource: ${rule.resource}`);
    if (rule.description) {
      lines.push(`    description: ${rule.description}`);
    }
    lines.push('');
  });
  lines.push(`deny:`);
  policy.deny.forEach(rule => {
    lines.push(`  - action: ${rule.action}`);
    lines.push(`    resource: ${rule.resource}`);
    if (rule.description) {
      lines.push(`    description: ${rule.description}`);
    }
    lines.push('');
  });
  lines.push(`constraints:`);
  lines.push(`  max_execution_time: ${policy.constraints.maxExecutionTime}`);
  lines.push(`  audit_level: ${policy.constraints.auditLevel}`);
  lines.push(`  require_approval_for:`);
  policy.constraints.requireApprovalFor.forEach(action => {
    lines.push(`    - ${action}`);
  });
  
  return lines.join('\n');
}
