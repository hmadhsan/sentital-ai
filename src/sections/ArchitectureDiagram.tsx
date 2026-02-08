/**
 * Architecture Diagram
 * 
 * Visual "Big Picture" of the Secure AI Agent System
 * Similar style to the reference diagram but for our capability-based architecture
 */

import { Card, CardContent } from '@/components/ui/card';

export function ArchitectureDiagram() {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">System Architecture</h2>
        <p className="text-slate-500">Capability-based security by design</p>
      </div>

      <Card className="border-slate-200 bg-slate-950 overflow-hidden">
        <CardContent className="p-8">
          <svg viewBox="0 0 900 700" className="w-full h-auto">
            {/* Background Grid */}
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="900" height="700" fill="url(#grid)" />

            {/* Title */}
            <text x="450" y="30" textAnchor="middle" fill="#94a3b8" fontSize="14" fontFamily="system-ui">
              Big Picture
            </text>

            {/* === LEFT SIDE: User & Input === */}
            {/* User / CLI / UI */}
            <g transform="translate(50, 80)">
              <rect x="0" y="0" width="140" height="60" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="70" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="system-ui">
                User / CLI / UI
              </text>
              <text x="70" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                submit, approve, view
              </text>
            </g>

            {/* === TOP: External Skills */}
            {/* Capability Registry */}
            <g transform="translate(680, 80)">
              <rect x="0" y="0" width="160" height="60" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="80" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Capability Registry
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                whitelist of permissions
              </text>
            </g>

            {/* === CENTER: Control Plane */}
            {/* Planner Service */}
            <g transform="translate(320, 80)">
              <rect x="0" y="0" width="160" height="60" rx="4" fill="#1e293b" stroke="#3b82f6" strokeWidth="2" />
              <text x="80" y="20" textAnchor="middle" fill="#60a5fa" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Planner Service
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                intent → structured plan
              </text>
            </g>

            {/* === MIDDLE: Core Components */}
            {/* Capability Enforcer */}
            <g transform="translate(320, 200)">
              <rect x="0" y="0" width="160" height="80" rx="4" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
              <text x="80" y="20" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Capability Enforcer
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="system-ui">
                SINGLE POINT OF TRUTH
              </text>
              <text x="80" y="54" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                validates • enforces • audits
              </text>
            </g>

            {/* Task Store */}
            <g transform="translate(100, 320)">
              <rect x="0" y="0" width="160" height="100" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="80" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Task Store
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                tasks, plans, executions
              </text>
              <text x="80" y="54" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="system-ui">
                states: pending → approved
              </text>
              <text x="80" y="70" textAnchor="middle" fill="#475569" fontSize="8" fontFamily="system-ui">
                → running → completed
              </text>
            </g>

            {/* Approval Queue */}
            <g transform="translate(320, 340)">
              <rect x="0" y="0" width="160" height="60" rx="4" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="80" y="20" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Approval Flow
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                human-in-the-loop
              </text>
            </g>

            {/* Sandbox Pool */}
            <g transform="translate(540, 320)">
              <rect x="0" y="0" width="160" height="100" rx="4" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
              <text x="80" y="20" textAnchor="middle" fill="#c084fc" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Sandbox Pool
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="system-ui">
                isolated execution
              </text>
              <text x="80" y="54" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                fs jail • network sandbox
              </text>
              <text x="80" y="70" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                no shell • no escape
              </text>
            </g>

            {/* === BOTTOM: Outputs */}
            {/* Audit Log */}
            <g transform="translate(320, 500)">
              <rect x="0" y="0" width="160" height="80" rx="4" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />
              <text x="80" y="20" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Audit Log
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="system-ui">
                append-only • tamper-evident
              </text>
              <text x="80" y="54" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                integrity hash chain
              </text>
            </g>

            {/* Results / Artifacts */}
            <g transform="translate(100, 500)">
              <rect x="0" y="0" width="160" height="80" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="80" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Results
              </text>
              <text x="80" y="38" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
                outputs, files, responses
              </text>
              <text x="80" y="54" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                by task_id
              </text>
            </g>

            {/* === RIGHT SIDE: Skill/Plugin System */}
            {/* Action Types */}
            <g transform="translate(740, 200)">
              <rect x="0" y="0" width="120" height="100" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="60" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="system-ui">
                Action Types
              </text>
              <text x="60" y="40" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                fs.read
              </text>
              <text x="60" y="54" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                browser.visit
              </text>
              <text x="60" y="68" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                comm.mailto
              </text>
              <text x="60" y="82" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                api.get
              </text>
            </g>

            {/* === ARROWS / CONNECTIONS === */}
            {/* User → Planner */}
            <path d="M 190 110 L 320 110" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrowhead)" />
            <text x="255" y="100" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">task</text>

            {/* Planner → Capability Enforcer */}
            <path d="M 400 140 L 400 200" fill="none" stroke="#3b82f6" strokeWidth="1.5" markerEnd="url(#arrowhead-blue)" />
            <text x="415" y="175" textAnchor="start" fill="#3b82f6" fontSize="8" fontFamily="system-ui">plan</text>

            {/* Capability Registry → Enforcer */}
            <path d="M 680 140 L 480 200" fill="none" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="4,4" markerEnd="url(#arrowhead-green)" />
            <text x="590" y="160" textAnchor="middle" fill="#22c55e" fontSize="8" fontFamily="system-ui">capabilities</text>

            {/* Enforcer → Task Store */}
            <path d="M 320 260 L 260 320" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrowhead)" />
            <text x="280" y="295" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">validate</text>

            {/* Enforcer → Approval Flow */}
            <path d="M 400 280 L 400 340" fill="none" stroke="#f59e0b" strokeWidth="1.5" markerEnd="url(#arrowhead-amber)" />
            <text x="415" y="315" textAnchor="start" fill="#f59e0b" fontSize="8" fontFamily="system-ui">needs approval</text>

            {/* Approval Flow → Sandbox */}
            <path d="M 480 370 L 540 370" fill="none" stroke="#22c55e" strokeWidth="1.5" markerEnd="url(#arrowhead-green)" />
            <text x="510" y="360" textAnchor="middle" fill="#22c55e" fontSize="8" fontFamily="system-ui">approved</text>

            {/* Task Store → Sandbox */}
            <path d="M 260 370 L 540 370" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrowhead)" />

            {/* Sandbox → Results */}
            <path d="M 540 420 L 180 500" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrowhead)" />
            <text x="340" y="470" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">output</text>

            {/* Sandbox → Audit Log */}
            <path d="M 620 420 L 480 500" fill="none" stroke="#06b6d4" strokeWidth="1.5" markerEnd="url(#arrowhead-cyan)" />
            <text x="570" y="470" textAnchor="middle" fill="#06b6d4" fontSize="8" fontFamily="system-ui">log</text>

            {/* Task Store → Audit Log */}
            <path d="M 180 420 L 320 500" fill="none" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4,4" markerEnd="url(#arrowhead-cyan)" />
            <text x="230" y="470" textAnchor="middle" fill="#06b6d4" fontSize="8" fontFamily="system-ui">state changes</text>

            {/* Action Types → Sandbox */}
            <path d="M 740 250 L 700 350" fill="none" stroke="#a855f7" strokeWidth="1.5" strokeDasharray="4,4" markerEnd="url(#arrowhead-purple)" />
            <text x="740" y="310" textAnchor="middle" fill="#a855f7" fontSize="8" fontFamily="system-ui">actions</text>

            {/* User → Approval Flow (dotted - approval path) */}
            <path d="M 120 140 L 320 370" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,4" markerEnd="url(#arrowhead-amber)" />
            <text x="180" y="270" textAnchor="middle" fill="#f59e0b" fontSize="8" fontFamily="system-ui">approve/deny</text>

            {/* === MARKER DEFINITIONS === */}
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#475569" />
              </marker>
              <marker id="arrowhead-blue" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#3b82f6" />
              </marker>
              <marker id="arrowhead-green" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#22c55e" />
              </marker>
              <marker id="arrowhead-amber" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#f59e0b" />
              </marker>
              <marker id="arrowhead-cyan" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#06b6d4" />
              </marker>
              <marker id="arrowhead-purple" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#a855f7" />
              </marker>
            </defs>

            {/* === SECURITY BADGE === */}
            <g transform="translate(680, 500)">
              <rect x="0" y="0" width="180" height="80" rx="4" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
              <text x="90" y="20" textAnchor="middle" fill="#4ade80" fontSize="10" fontWeight="600" fontFamily="system-ui">
                SECURITY INVARIANTS
              </text>
              <text x="90" y="40" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="system-ui">
                No capability = Impossible
              </text>
              <text x="90" y="55" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="system-ui">
                All actions audited
              </text>
              <text x="90" y="70" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="system-ui">
                Planner ≠ Executor
              </text>
            </g>

            {/* === IMPOSSIBLE ZONE === */}
            <g transform="translate(740, 360)">
              <rect x="0" y="0" width="120" height="80" rx="4" fill="#1e293b" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4,4" />
              <text x="60" y="25" textAnchor="middle" fill="#ef4444" fontSize="10" fontWeight="600" fontFamily="system-ui">
                IMPOSSIBLE
              </text>
              <text x="60" y="45" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                shell.exec
              </text>
              <text x="60" y="60" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="system-ui">
                fs.delete:/etc
              </text>
            </g>

          </svg>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <LegendItem color="bg-blue-500" label="Data Flow" />
        <LegendItem color="bg-green-500" label="Security Enforcement" />
        <LegendItem color="bg-amber-500" label="Approval Required" />
        <LegendItem color="bg-cyan-500" label="Audit Trail" />
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-3 h-3 rounded-full ${color}`} />
      <span className="text-sm text-slate-600">{label}</span>
    </div>
  );
}
