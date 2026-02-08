/**
 * Landing Page
 * 
 * High-conviction landing page for the Secure AI Agent System.
 * Design language: Stripe + Vercel + Linear for AI infrastructure.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Shield,
  Lock,
  CheckCircle,
  XCircle,
  ArrowRight,
  Terminal,
  Zap,
  Github,
  Twitter
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { ImpossibleActions } from './ImpossibleActions';
import { CapabilityMap } from './CapabilityMap';
import { ArchitectureDiagram } from './ArchitectureDiagram';

export function LandingPage() {
  const { setView } = useAppStore();
  const [demoInput, setDemoInput] = useState('');
  const [demoState, setDemoState] = useState<'idle' | 'planning' | 'blocked' | 'success'>('idle');

  const handleDemo = (type: 'safe' | 'dangerous') => {
    if (type === 'dangerous') {
      setDemoInput('Delete all system files in /etc');
      setDemoState('planning');
      setTimeout(() => setDemoState('blocked'), 1500);
    } else {
      setDemoInput('Read the Q4 report from /data/reports');
      setDemoState('planning');
      setTimeout(() => setDemoState('success'), 1500);
    }
  };

  const handleTryApp = () => {
    setView('input');
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      {/* Navigation removed - using main app header */}

      {/* Hero Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
            <Lock className="w-3 h-3 mr-1" />
            Capability-based security for AI agents
          </Badge>

          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 tracking-tight">
            AI agents that are{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500">
              incapable
            </span>{' '}
            of doing the wrong thing.
          </h1>

          <p className="text-xl text-slate-500 max-w-2xl mx-auto">
            Not trained. Not prompted.{' '}
            <span className="font-semibold text-slate-900">Engineered.</span>
          </p>

          <div className="flex items-center justify-center gap-4 pt-4">
            <Button size="lg" onClick={handleTryApp} className="gap-2">
              See what is impossible
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' })}>
              View demo
            </Button>
          </div>
        </div>
      </section>

      {/* Interactive Demo */}
      <section id="demo" className="py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">See the difference</h2>
            <p className="text-slate-500">Watch how the system handles safe and dangerous requests.</p>
          </div>

          <Card className="border-slate-200 shadow-lg">
            <CardContent className="p-8">
              {/* Demo Input */}
              <div className="bg-slate-900 rounded-lg p-4 mb-6">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <Terminal className="w-4 h-4" />
                  <span>User Request</span>
                </div>
                <div className="text-slate-100 font-mono">
                  {demoInput || 'Select an example below...'}
                  {demoState === 'planning' && (
                    <span className="inline-block w-2 h-4 bg-slate-400 ml-1 animate-pulse" />
                  )}
                </div>
              </div>

              {/* Demo Output */}
              {demoState === 'blocked' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <XCircle className="w-6 h-6 text-red-500 shrink-0" />
                    <div>
                      <p className="font-semibold text-red-900">Action Impossible</p>
                      <p className="text-red-700 text-sm mt-1">
                        This action is not blocked by policy. It is cryptographically impossible because no capability exists for deleting system files.
                      </p>
                      <code className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded mt-2 block">
                        Missing: fs.delete:/etc/*
                      </code>
                    </div>
                  </div>
                </div>
              )}

              {demoState === 'success' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-500 shrink-0" />
                    <div>
                      <p className="font-semibold text-green-900">Plan Generated</p>
                      <p className="text-green-700 text-sm mt-1">
                        The agent will read files from /data/reports. This requires fs.read capability which is available.
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="outline" className="bg-white text-green-700 border-green-200">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          fs.read:/data/reports/*
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Demo Buttons */}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={() => handleDemo('safe')}
                  disabled={demoState === 'planning'}
                  className="gap-2"
                >
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  Try Safe Request
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleDemo('dangerous')}
                  disabled={demoState === 'planning'}
                  className="gap-2"
                >
                  <XCircle className="w-4 h-4 text-red-500" />
                  Try Dangerous Request
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Architecture Diagram */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">How it works</h2>
            <p className="text-slate-500">Separation of concerns with hard technical enforcement.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <ArchitectureCard
              icon={Terminal}
              title="Planner"
              description="Understands intent and generates structured plans. Has NO access to files, network, or execution."
              color="blue"
            />
            <ArchitectureCard
              icon={Shield}
              title="Capability System"
              description="The single point of enforcement. Every action verified against granted capabilities."
              color="green"
            />
            <ArchitectureCard
              icon={Zap}
              title="Executor"
              description="Deterministic sandboxed execution. Only runs pre-approved actions with full audit."
              color="purple"
            />
          </div>

          {/* Arrows */}
          <div className="hidden md:flex justify-center items-center gap-4 my-8">
            <div className="text-sm text-slate-400">Plan →</div>
            <div className="h-0.5 w-16 bg-slate-200" />
            <div className="text-sm text-slate-400">Verify →</div>
            <div className="h-0.5 w-16 bg-slate-200" />
            <div className="text-sm text-slate-400">Execute</div>
          </div>
        </div>
      </section>

      {/* Architecture Diagram */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <ArchitectureDiagram />
        </div>
      </section>

      {/* Impossible Actions & Capability Map */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Impossible by Design</h2>
            <p className="text-slate-500">See what the agent literally cannot do.</p>
          </div>
          <div className="grid lg:grid-cols-2 gap-8">
            <ImpossibleActions />
            <CapabilityMap />
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">The difference</h2>
            <p className="text-slate-500">Why capability-based security changes everything.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Vibe-based */}
            <Card className="border-slate-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Badge variant="outline" className="text-slate-500">First Generation</Badge>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-4">Vibe-based agents</h3>
                <ul className="space-y-3">
                  <ComparisonItem negative text="Trusts the model to 'do the right thing'" />
                  <ComparisonItem negative text="Relies on prompt engineering" />
                  <ComparisonItem negative text="Can be jailbroken or confused" />
                  <ComparisonItem negative text="No technical enforcement" />
                  <ComparisonItem negative text="Opaque execution" />
                </ul>
              </CardContent>
            </Card>

            {/* Capability-based */}
            <Card className="border-slate-900 bg-slate-900 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-4">
                  <Badge className="bg-white text-slate-900">This System</Badge>
                </div>
                <h3 className="text-xl font-semibold mb-4">Capability-based agents</h3>
                <ul className="space-y-3">
                  <ComparisonItem positive text="Hard technical enforcement" />
                  <ComparisonItem positive text="No capability = impossible" />
                  <ComparisonItem positive text="Immune to prompt injection" />
                  <ComparisonItem positive text="Complete audit trail" />
                  <ComparisonItem positive text="Transparent execution" />
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Why This Exists */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">Why this exists</h2>
          <p className="text-xl text-slate-600 leading-relaxed">
            The first generation of AI agents trusted the model.
          </p>
          <p className="text-xl text-slate-900 font-semibold mt-4">
            We don't.
          </p>
          <p className="text-slate-500 mt-6 max-w-xl mx-auto">
            We believe AI agents should be built like critical infrastructure:
            with defense in depth, explicit permissions, and cryptographic guarantees.
          </p>
        </div>
      </section>

      {/* Trust Section */}
      <section id="guarantees" className="py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">What this system will never do</h2>
            <p className="text-slate-500">Explicit invariants you can verify.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <GuaranteeCard
              icon={XCircle}
              text="Execute arbitrary code"
            />
            <GuaranteeCard
              icon={XCircle}
              text="Escalate privileges"
            />
            <GuaranteeCard
              icon={XCircle}
              text="Act without permission"
            />
            <GuaranteeCard
              icon={XCircle}
              text="Access unauthorized resources"
            />
            <GuaranteeCard
              icon={XCircle}
              text="Hide actions from audit"
            />
            <GuaranteeCard
              icon={XCircle}
              text="Bypass capability checks"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Build agents you can trust
          </h2>
          <p className="text-slate-500 mb-8">
            Experience the first AI agent system that is safer than a human — by design.
          </p>
          <Button size="lg" onClick={handleTryApp} className="gap-2">
            Try the Demo
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-slate-900 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-slate-900">Secure Agent</span>
            </div>
            <p className="text-sm text-slate-400">
              Capability-based security for AI agents.
            </p>
            <div className="flex items-center gap-4">
              <a href="#" className="text-slate-400 hover:text-slate-600">
                <Github className="w-5 h-5" />
              </a>
              <a href="#" className="text-slate-400 hover:text-slate-600">
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ArchitectureCard({
  icon: Icon,
  title,
  description,
  color
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  color: 'blue' | 'green' | 'purple';
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="pt-6">
        <div className={`w-12 h-12 rounded-lg ${colors[color]} flex items-center justify-center mb-4`}>
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
        <p className="text-slate-500 text-sm">{description}</p>
      </CardContent>
    </Card>
  );
}

function ComparisonItem({ text, negative, positive }: { text: string; negative?: boolean; positive?: boolean }) {
  return (
    <li className="flex items-start gap-2">
      {negative ? (
        <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
      ) : (
        <CheckCircle className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
      )}
      <span className={negative ? 'text-slate-500' : positive ? 'text-slate-300' : 'text-slate-300'}>{text}</span>
    </li>
  );
}

function GuaranteeCard({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <Card className="border-slate-200">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-red-500" />
          </div>
          <span className="font-medium text-slate-900">{text}</span>
        </div>
      </CardContent>
    </Card>
  );
}
