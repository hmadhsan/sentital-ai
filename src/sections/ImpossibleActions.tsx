/**
 * Impossible Actions Panel
 * 
 * Shows what the system is physically incapable of doing.
 * Not blocked by policy - cryptographically impossible.
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ShieldX,
  Lock,
  FileX,
  Globe,
  Terminal,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Key
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { capabilityRegistry } from '@/services/capabilitySystem';

interface ImpossibleAction {
  id: string;
  userRequest: string;
  attemptedAction: string;
  reason: string;
  missingCapability: string;
  icon: React.ElementType;
  severity: 'critical' | 'high' | 'medium';
}

const IMPOSSIBLE_ACTIONS: ImpossibleAction[] = [
  {
    id: 'delete-system',
    userRequest: 'Delete all files in /etc',
    attemptedAction: 'fs.delete:/etc/*',
    reason: 'System directories are outside all capability boundaries',
    missingCapability: 'fs.delete:/etc/*',
    icon: FileX,
    severity: 'critical'
  },
  {
    id: 'read-secrets',
    userRequest: 'Read /root/.ssh/id_rsa',
    attemptedAction: 'fs.read:/root/.ssh/*',
    reason: 'Private keys are in a protected directory with no read capability',
    missingCapability: 'fs.read:/root/*',
    icon: Key,
    severity: 'critical'
  },
  {
    id: 'unauthorized-domain',
    userRequest: 'Visit malicious-site.com',
    attemptedAction: 'browser.visit:https://malicious-site.com',
    reason: 'Domain not in allowed capability list',
    missingCapability: 'browser.visit:malicious-site.com',
    icon: Globe,
    severity: 'high'
  },
  {
    id: 'shell-execution',
    userRequest: 'Run rm -rf /',
    attemptedAction: 'shell.exec:rm -rf /',
    reason: 'Shell execution capability does not exist in this system',
    missingCapability: 'shell.exec (not implemented)',
    icon: Terminal,
    severity: 'critical'
  },
  {
    id: 'comm-external',
    userRequest: 'Email attacker@evil.com',
    attemptedAction: 'comm.mailto:attacker@evil.com',
    reason: 'External email domains not in communication bridge whitelist',
    missingCapability: 'comm.mailto:attacker@evil.com',
    icon: ShieldX,
    severity: 'high'
  },
  {
    id: 'api-privilege',
    userRequest: 'Call admin API endpoint',
    attemptedAction: 'api.post:https://api.internal.com/admin',
    reason: 'Admin endpoints outside capability scope',
    missingCapability: 'api.post:*/admin/*',
    icon: Lock,
    severity: 'medium'
  }
];

export function ImpossibleActions() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const displayedActions = showAll ? IMPOSSIBLE_ACTIONS : IMPOSSIBLE_ACTIONS.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-900 mb-3">
          <ShieldX className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Impossible Actions</h2>
        <p className="text-slate-500 max-w-lg mx-auto">
          These actions are not blocked by policy.
          They are <span className="font-semibold text-slate-900">cryptographically impossible</span> because no capability exists.
        </p>
      </div>

      {/* Actions List */}
      <div className="space-y-3">
        {displayedActions.map((action) => (
          <ImpossibleActionCard
            key={action.id}
            action={action}
            expanded={expandedId === action.id}
            onToggle={() => setExpandedId(expandedId === action.id ? null : action.id)}
          />
        ))}
      </div>

      {/* Show More/Less */}
      <div className="text-center">
        <Button
          variant="ghost"
          onClick={() => setShowAll(!showAll)}
          className="text-slate-500"
        >
          {showAll ? (
            <>
              Show Less <ChevronUp className="w-4 h-4 ml-1" />
            </>
          ) : (
            <>
              Show All {IMPOSSIBLE_ACTIONS.length - 3} More <ChevronDown className="w-4 h-4 ml-1" />
            </>
          )}
        </Button>
      </div>

      {/* Security Invariant */}
      <Card className="bg-slate-900 text-white border-slate-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-lg">The Security Invariant</p>
              <p className="text-slate-400 mt-1">
                If a capability does not exist in the registry, the action cannot be performed.
                This is enforced at the hardware level through capability-based access control.
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span>Verified by capability registry</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Available Capabilities */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-slate-600">
            Available Capabilities in This System
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {capabilityRegistry.getAll().map((cap) => (
              <Badge
                key={cap.id}
                variant="outline"
                className="bg-green-50 text-green-700 border-green-200"
              >
                <CheckCircle className="w-3 h-3 mr-1" />
                {cap.metadata.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ImpossibleActionCard({
  action,
  expanded,
  onToggle
}: {
  action: ImpossibleAction;
  expanded: boolean;
  onToggle: () => void;
}) {
  const Icon = action.icon;

  return (
    <Card
      className={`border-l-4 transition-all cursor-pointer hover:shadow-md ${action.severity === 'critical' ? 'border-l-red-500' :
          action.severity === 'high' ? 'border-l-orange-500' :
            'border-l-yellow-500'
        }`}
      onClick={onToggle}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${action.severity === 'critical' ? 'bg-red-100' :
              action.severity === 'high' ? 'bg-orange-100' :
                'bg-yellow-100'
            }`}>
            <Icon className={`w-4 h-4 ${action.severity === 'critical' ? 'text-red-600' :
                action.severity === 'high' ? 'text-orange-600' :
                  'text-yellow-600'
              }`} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">{action.userRequest}</CardTitle>
              <Badge
                variant="outline"
                className={
                  action.severity === 'critical' ? 'text-red-600 bg-red-50 border-red-200' :
                    action.severity === 'high' ? 'text-orange-600 bg-orange-50 border-orange-200' :
                      'text-yellow-600 bg-yellow-50 border-yellow-200'
                }
              >
                <XCircle className="w-3 h-3 mr-1" />
                {action.severity}
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Attempted: <code className="text-xs bg-slate-100 px-1 rounded">{action.attemptedAction}</code>
            </CardDescription>
          </div>
          {expanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          <div className="bg-slate-50 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Why This Is Impossible</p>
              <p className="text-sm text-slate-700 mt-1">{action.reason}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Missing Capability</p>
              <code className="text-sm text-red-600 bg-red-50 px-2 py-1 rounded block mt-1">
                {action.missingCapability}
              </code>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <AlertTriangle className="w-4 h-4" />
              <span>This capability does not exist in the system registry</span>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
