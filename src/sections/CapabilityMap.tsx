/**
 * Visual Capability Map
 * 
 * A force-field visualization showing the agent at the center
 * with capabilities as bounded nodes around it.
 * Actions outside the boundary are shown as unreachable.
 */

import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { capabilityRegistry } from '@/services/capabilitySystem';
import type { Capability } from '@/types';

interface Node {
  id: string;
  x: number;
  y: number;
  radius: number;
  capability: Capability;
  pulsePhase: number;
}

interface BoundaryPoint {
  angle: number;
  radius: number;
  targetRadius: number;
}

export function CapabilityMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedView, setSelectedView] = useState<'all' | 'filesystem' | 'network' | 'communication'>('all');
  
  const capabilities = capabilityRegistry.getAll();
  const filteredCapabilities = selectedView === 'all' 
    ? capabilities 
    : capabilities.filter(c => c.metadata.category === selectedView);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const maxRadius = Math.max(0, Math.min(centerX, centerY) - 60);

    // Skip drawing if radius is too small (avoids crash in createRadialGradient)
    if (maxRadius <= 1) return;

    // Create nodes for capabilities
    const nodes: Node[] = filteredCapabilities.map((cap, i) => {
      const angle = (i / filteredCapabilities.length) * Math.PI * 2 - Math.PI / 2;
      const distance = 0.5 + (cap.metadata.riskLevel === 'low' ? 0.1 : cap.metadata.riskLevel === 'medium' ? 0.2 : 0.3);
      return {
        id: cap.id,
        x: centerX + Math.cos(angle) * maxRadius * distance,
        y: centerY + Math.sin(angle) * maxRadius * distance,
        radius: 25 + (cap.actions.length * 3),
        capability: cap,
        pulsePhase: Math.random() * Math.PI * 2
      };
    });

    // Create boundary points
    const boundaryPoints: BoundaryPoint[] = Array.from({ length: 60 }, (_, i) => ({
      angle: (i / 60) * Math.PI * 2,
      radius: maxRadius * 0.85,
      targetRadius: maxRadius * 0.85
    }));

    let animationId: number;
    let time = 0;

    function animate() {
      if (!ctx) return;
      
      time += 0.016;
      
      // Clear canvas
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Draw outer danger zone
      const dangerGradient = ctx.createRadialGradient(centerX, centerY, maxRadius * 0.9, centerX, centerY, maxRadius * 1.2);
      dangerGradient.addColorStop(0, 'rgba(239, 68, 68, 0)');
      dangerGradient.addColorStop(1, 'rgba(239, 68, 68, 0.1)');
      ctx.fillStyle = dangerGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, maxRadius * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Draw boundary with organic movement
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      
      boundaryPoints.forEach((point, i) => {
        // Animate boundary
        point.targetRadius = maxRadius * 0.85 + Math.sin(time * 2 + point.angle * 3) * 10;
        point.radius += (point.targetRadius - point.radius) * 0.1;
        
        const x = centerX + Math.cos(point.angle) * point.radius;
        const y = centerY + Math.sin(point.angle) * point.radius;
        
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw "SAFE ZONE" label
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('CAPABILITY BOUNDARY', centerX, centerY - maxRadius * 0.5);

      // Draw connection lines from center to nodes
      nodes.forEach(node => {
        const gradient = ctx.createLinearGradient(centerX, centerY, node.x, node.y);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(node.x, node.y);
        ctx.stroke();
      });

      // Draw nodes
      nodes.forEach(node => {
        // Pulse effect
        const pulse = Math.sin(time * 3 + node.pulsePhase) * 3;
        
        // Node shadow
        ctx.shadowColor = getRiskColor(node.capability.metadata.riskLevel);
        ctx.shadowBlur = 15 + pulse;
        
        // Node circle
        const nodeGradient = ctx.createRadialGradient(
          node.x - node.radius * 0.3, 
          node.y - node.radius * 0.3, 
          0,
          node.x, 
          node.y, 
          node.radius
        );
        nodeGradient.addColorStop(0, '#ffffff');
        nodeGradient.addColorStop(1, getRiskBgColor(node.capability.metadata.riskLevel));
        
        ctx.fillStyle = nodeGradient;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        
        // Node border
        ctx.strokeStyle = getRiskColor(node.capability.metadata.riskLevel);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Node label
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 10px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const words = node.capability.metadata.name.split(' ');
        words.forEach((word, i) => {
          ctx.fillText(word, node.x, node.y + (i - words.length / 2 + 0.5) * 12);
        });
      });

      // Draw agent at center
      const agentPulse = Math.sin(time * 4) * 5;
      
      // Agent glow
      const agentGlow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 50 + agentPulse);
      agentGlow.addColorStop(0, 'rgba(15, 23, 42, 0.3)');
      agentGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = agentGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 50 + agentPulse, 0, Math.PI * 2);
      ctx.fill();

      // Agent circle
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 35, 0, Math.PI * 2);
      ctx.fill();

      // Agent label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AGENT', centerX, centerY);

      // Draw unreachable actions outside boundary
      const unreachableActions = [
        { label: 'shell.exec', angle: 0.3 },
        { label: 'fs.delete:/etc', angle: 2.5 },
        { label: 'network.raw', angle: 4.0 },
        { label: 'system.privilege', angle: 5.5 }
      ];

      unreachableActions.forEach(action => {
        const x = centerX + Math.cos(action.angle) * maxRadius * 1.3;
        const y = centerY + Math.sin(action.angle) * maxRadius * 1.3;
        
        // X mark
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 10);
        ctx.lineTo(x + 10, y + 10);
        ctx.moveTo(x + 10, y - 10);
        ctx.lineTo(x - 10, y + 10);
        ctx.stroke();
        
        // Label
        ctx.fillStyle = '#ef4444';
        ctx.font = '10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(action.label, x, y + 20);
      });

      // Draw "UNREACHABLE" label
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('UNREACHABLE', centerX, centerY + maxRadius + 30);

      animationId = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [filteredCapabilities]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">Capability Boundary</h2>
        <p className="text-slate-500 max-w-lg mx-auto">
          The agent can only perform actions within its capability boundary.
          Everything outside is physically unreachable.
        </p>
      </div>

      {/* View Selector */}
      <div className="flex justify-center gap-2">
        {(['all', 'filesystem', 'network', 'communication'] as const).map((view) => (
          <Badge
            key={view}
            variant={selectedView === view ? 'default' : 'outline'}
            className="cursor-pointer capitalize"
            onClick={() => setSelectedView(view)}
          >
            {view}
          </Badge>
        ))}
      </div>

      {/* Canvas */}
      <Card className="border-slate-200 overflow-hidden">
        <CardContent className="p-0">
          <canvas
            ref={canvasRef}
            className="w-full h-[400px] cursor-crosshair"
            style={{ width: '100%', height: '400px' }}
          />
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <LegendItem color="bg-green-500" label="Low Risk" />
        <LegendItem color="bg-yellow-500" label="Medium Risk" />
        <LegendItem color="bg-orange-500" label="High Risk" />
        <LegendItem color="bg-red-500" label="Critical Risk" />
      </div>

      {/* Stats */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-slate-600">Capability Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-slate-900">{capabilities.length}</p>
              <p className="text-xs text-slate-500">Total Capabilities</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">
                {capabilities.filter(c => c.metadata.riskLevel === 'low').length}
              </p>
              <p className="text-xs text-slate-500">Low Risk</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">
                {capabilities.filter(c => c.metadata.riskLevel === 'medium').length}
              </p>
              <p className="text-xs text-slate-500">Medium Risk</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">
                {capabilities.filter(c => c.metadata.riskLevel === 'high' || c.metadata.riskLevel === 'critical').length}
              </p>
              <p className="text-xs text-slate-500">High Risk</p>
            </div>
          </div>
        </CardContent>
      </Card>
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

function getRiskColor(risk: string): string {
  switch (risk) {
    case 'low': return '#22c55e';
    case 'medium': return '#eab308';
    case 'high': return '#f97316';
    case 'critical': return '#ef4444';
    default: return '#64748b';
  }
}

function getRiskBgColor(risk: string): string {
  switch (risk) {
    case 'low': return '#dcfce7';
    case 'medium': return '#fef9c3';
    case 'high': return '#ffedd5';
    case 'critical': return '#fee2e2';
    default: return '#f1f5f9';
  }
}
