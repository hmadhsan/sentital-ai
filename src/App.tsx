/**
 * Secure AI Agent System - Main Application
 * 
 * A capability-based AI agent system that is physically incapable
 * of performing unauthorized actions by design.
 */

import { useState } from 'react';
import { useAppStore, type Notification } from '@/store/appStore';
import { TaskInput } from '@/sections/TaskInput';
import { PlanReview } from '@/sections/PlanReview';
import { ExecutionMonitor } from '@/sections/ExecutionMonitor';
import { AuditLogView } from '@/sections/AuditLog';
import { LandingPage } from '@/sections/LandingPage';

import { ExecutionReplay } from '@/sections/ExecutionReplay';
import { ConfidenceMeter } from '@/sections/ConfidenceMeter';
import { PolicyAsCode } from '@/sections/PolicyAsCode';


import { Toaster } from '@/components/ui/sonner';
import {
  Shield,
  FileText,
  Activity,
  Settings,
  Home,
  Menu,
  Play,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

function App() {
  const { currentView, setView, notifications, removeNotification, runAutoDemo } = useAppStore();
  const [isDemoRunning, setIsDemoRunning] = useState(false);

  const handleAutoDemo = async () => {
    setIsDemoRunning(true);
    try {
      await runAutoDemo();
    } finally {
      setIsDemoRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-slate-900">Sentinel AI</h1>
              <p className="text-xs text-slate-500">Capability-Based Security</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            <NavButton
              active={currentView === 'landing'}
              onClick={() => setView('landing')}
              icon={Home}
              label="Home"
            />
            <NavButton
              active={currentView === 'input'}
              onClick={() => setView('input')}
              icon={Settings}
              label="Task"
            />
            <NavButton
              active={currentView === 'review'}
              onClick={() => setView('review')}
              icon={Shield}
              label="Review"
              disabled={currentView !== 'review' && currentView !== 'monitor' && currentView !== 'audit'}
            />
            <NavButton
              active={currentView === 'monitor'}
              onClick={() => setView('monitor')}
              icon={Activity}
              label="Monitor"
              disabled={currentView !== 'monitor' && currentView !== 'audit'}
            />
            <NavButton
              active={currentView === 'audit'}
              onClick={() => setView('audit')}
              icon={FileText}
              label="Audit"
            />
          </nav>

          {/* Mobile Navigation */}
          <Sheet>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2 mt-4">
                <MobileNavButton
                  active={currentView === 'landing'}
                  onClick={() => setView('landing')}
                  icon={Home}
                  label="Home"
                />
                <MobileNavButton
                  active={currentView === 'input'}
                  onClick={() => setView('input')}
                  icon={Settings}
                  label="Task"
                />
                <MobileNavButton
                  active={currentView === 'review'}
                  onClick={() => setView('review')}
                  icon={Shield}
                  label="Review"
                />
                <MobileNavButton
                  active={currentView === 'monitor'}
                  onClick={() => setView('monitor')}
                  icon={Activity}
                  label="Monitor"
                />
                <MobileNavButton
                  active={currentView === 'audit'}
                  onClick={() => setView('audit')}
                  icon={FileText}
                  label="Audit"
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {currentView === 'landing' && <LandingPage />}
        {currentView === 'input' && <Dashboard />}
        {currentView === 'review' && <PlanReview />}
        {currentView === 'monitor' && <ExecutionMonitor />}
        {currentView === 'audit' && <AuditLogView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Shield className="w-4 h-4 text-green-500" />
                Security Active
              </span>
              <span className="hidden md:inline">|</span>
              <span className="hidden md:inline">Capability-Based Enforcement</span>
            </div>
            <div>
              Sentinel AI — Capability-Based Security
            </div>
          </div>
        </div>
      </footer>

      {/* Notifications */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {notifications.map((notification: Notification) => (
          <div
            key={notification.id}
            className={`p-4 rounded-lg shadow-lg border max-w-sm animate-in slide-in-from-right ${notification.type === 'error' ? 'bg-red-50 border-red-200' :
              notification.type === 'success' ? 'bg-green-50 border-green-200' :
                notification.type === 'warning' ? 'bg-amber-50 border-amber-200' :
                  'bg-blue-50 border-blue-200'
              }`}
          >
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className={`font-medium ${notification.type === 'error' ? 'text-red-900' :
                  notification.type === 'success' ? 'text-green-900' :
                    notification.type === 'warning' ? 'text-amber-900' :
                      'text-blue-900'
                  }`}>
                  {notification.title}
                </p>
                <p className={`text-sm ${notification.type === 'error' ? 'text-red-700' :
                  notification.type === 'success' ? 'text-green-700' :
                    notification.type === 'warning' ? 'text-amber-700' :
                      'text-blue-700'
                  }`}>
                  {notification.message}
                </p>
              </div>
              <button
                onClick={() => removeNotification(notification.id)}
                className="text-slate-400 hover:text-slate-600"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>

      <Toaster />

      {/* Auto Demo - Record screen while this runs */}
      <div className="fixed bottom-4 left-4 z-50">
        <Button
          onClick={handleAutoDemo}
          disabled={isDemoRunning}
          size="lg"
          className="shadow-lg gap-2 bg-slate-900 hover:bg-slate-800"
        >
          {isDemoRunning ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Demo running…
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Auto Demo
            </>
          )}
        </Button>
        <p className="text-xs text-slate-500 mt-1.5 max-w-[160px]">
          Safe flow + security block. ~45s. Record your screen.
        </p>
      </div>
    </div>
  );
}

/**
 * Dashboard - Main app interface with all new sections
 */
function Dashboard() {
  return (
    <div className="space-y-12">
      {/* Task Input */}
      <section>
        <TaskInput />
      </section>

      {/* Confidence Meter */}
      <section className="max-w-3xl mx-auto">
        <ConfidenceMeter />
      </section>



      {/* Execution Replay */}
      <section className="max-w-3xl mx-auto">
        <ExecutionReplay />
      </section>

      {/* Policy as Code */}
      <section className="max-w-3xl mx-auto">
        <PolicyAsCode />
      </section>




    </div>
  );
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function NavButton({
  active,
  onClick,
  icon: Icon,
  label,
  disabled = false
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  disabled?: boolean;
}) {
  return (
    <Button
      variant={active ? 'default' : 'ghost'}
      size="sm"
      onClick={onClick}
      disabled={disabled}
      className="gap-2"
    >
      <Icon className="w-4 h-4" />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}

function MobileNavButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <Button
      variant={active ? 'default' : 'ghost'}
      className="justify-start gap-3"
      onClick={onClick}
    >
      <Icon className="w-5 h-5" />
      {label}
    </Button>
  );
}

export default App;
