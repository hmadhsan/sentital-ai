/**
 * Audit Log Section
 * 
 * Complete audit trail of all actions.
 * Immutable, timestamped, integrity-verified.
 */

import { useState, useMemo } from 'react';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  ArrowLeft, 
  Search, 
  Download, 
  Shield, 
  CheckCircle,
  AlertTriangle,
  FileText,
  User,
  Settings,
  Filter
} from 'lucide-react';
import { auditService } from '@/services/auditService';
import type { AuditLog, AuditEventType, ActorType } from '@/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function AuditLogView() {
  const { setView } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEventType, setFilterEventType] = useState<string>('all');
  const [filterActor, setFilterActor] = useState<string>('all');

  // Get all logs from the audit service
  const allLogs = useMemo(() => auditService.getAllLogs(), []);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return allLogs.filter(log => {
      // Search filter
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = 
          log.eventType.toLowerCase().includes(searchLower) ||
          log.actor.toLowerCase().includes(searchLower) ||
          JSON.stringify(log.details).toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Event type filter
      if (filterEventType !== 'all' && log.eventType !== filterEventType) {
        return false;
      }

      // Actor filter
      if (filterActor !== 'all' && log.actor !== filterActor) {
        return false;
      }

      return true;
    });
  }, [allLogs, searchTerm, filterEventType, filterActor]);

  // Get unique event types and actors for filters
  const eventTypes = useMemo(() => {
    const types = new Set(allLogs.map(log => log.eventType));
    return Array.from(types);
  }, [allLogs]);

  const actors = useMemo(() => {
    const actorSet = new Set(allLogs.map(log => log.actor));
    return Array.from(actorSet);
  }, [allLogs]);

  // Verify integrity
  const integrityCheck = useMemo(() => auditService.verifyIntegrity(), [allLogs]);

  const handleBack = () => {
    setView('input');
  };

  const handleExport = (format: 'json' | 'csv') => {
    const data = auditService.exportLogs(format);
    const blob = new Blob([data], { 
      type: format === 'json' ? 'application/json' : 'text/csv' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
            <p className="text-slate-500">Complete record of all system actions</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport('json')}>
            <Download className="w-4 h-4 mr-1" />
            JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
            <Download className="w-4 h-4 mr-1" />
            CSV
          </Button>
        </div>
      </div>

      {/* Integrity Status */}
      <Card className={`border-l-4 ${integrityCheck.valid ? 'border-l-green-400' : 'border-l-red-400'}`}>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            {integrityCheck.valid ? (
              <CheckCircle className="w-6 h-6 text-green-500" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-red-500" />
            )}
            <div>
              <p className="font-medium text-slate-900">
                {integrityCheck.valid ? 'Integrity Verified' : 'Integrity Check Failed'}
              </p>
              <p className="text-sm text-slate-600">
                {integrityCheck.valid 
                  ? `All ${allLogs.length} log entries have valid integrity hashes.`
                  : `Found ${integrityCheck.errors.length} integrity violations.`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search logs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={filterEventType} onValueChange={setFilterEventType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Event Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Events</SelectItem>
                {eventTypes.map(type => (
                  <SelectItem key={type} value={type}>{formatEventType(type)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterActor} onValueChange={setFilterActor}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Actor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actors</SelectItem>
                {actors.map(actor => (
                  <SelectItem key={actor} value={actor}>{formatActor(actor as ActorType)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard 
          title="Total Events" 
          value={allLogs.length} 
          icon={FileText}
        />
        <StatCard 
          title="Filtered Events" 
          value={filteredLogs.length} 
          icon={Filter}
        />
        <StatCard 
          title="User Actions" 
          value={allLogs.filter(l => l.actor === 'user').length} 
          icon={User}
        />
        <StatCard 
          title="System Actions" 
          value={allLogs.filter(l => l.actor === 'system').length} 
          icon={Settings}
        />
      </div>

      {/* Log Entries */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Log Entries</CardTitle>
          <CardDescription>
            Showing {filteredLogs.length} of {allLogs.length} entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-2">
              {filteredLogs.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No log entries match your filters</p>
                </div>
              ) : (
                filteredLogs.map((log, index) => (
                  <LogEntryItem 
                    key={log.id} 
                    log={log} 
                    isLatest={index === 0}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

function LogEntryItem({ log, isLatest }: { log: AuditLog; isLatest: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div 
      className={`p-4 rounded-lg border transition-colors cursor-pointer hover:bg-slate-50 ${
        isLatest ? 'bg-blue-50/50 border-blue-200' : 'bg-white border-slate-200'
      }`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <EventIcon eventType={log.eventType} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-900">
              {formatEventType(log.eventType)}
            </span>
            <Badge variant="outline" className="text-xs">
              {formatActor(log.actor)}
            </Badge>
            <span className="text-xs text-slate-400">
              {log.timestamp.toLocaleString()}
            </span>
          </div>
          
          {log.taskId && (
            <p className="text-xs text-slate-500 mt-1">
              Task: {log.taskId.substring(0, 8)}...
            </p>
          )}
          
          {expanded && (
            <div className="mt-3 space-y-2">
              <div className="bg-slate-100 p-3 rounded text-xs font-mono overflow-auto">
                <pre>{JSON.stringify(log.details, null, 2)}</pre>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="w-3 h-3" />
                <span>Integrity: {log.integrity.substring(0, 16)}...</span>
              </div>
            </div>
          )}
          
          {!expanded && Object.keys(log.details).length > 0 && (
            <p className="text-xs text-slate-500 mt-1 truncate">
              {JSON.stringify(log.details).substring(0, 80)}...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  title, 
  value, 
  icon: Icon 
}: { 
  title: string; 
  value: number; 
  icon: React.ElementType;
}) {
  return (
    <Card className="border-slate-200">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
            <Icon className="w-5 h-5 text-slate-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500">{title}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EventIcon({ eventType }: { eventType: AuditEventType }) {
  const className = "w-5 h-5";
  
  if (eventType.includes('DENIED') || eventType.includes('FAILED') || eventType.includes('ERROR')) {
    return <AlertTriangle className={`${className} text-red-500`} />;
  }
  if (eventType.includes('GRANTED') || eventType.includes('COMPLETE')) {
    return <CheckCircle className={`${className} text-green-500`} />;
  }
  if (eventType.includes('BLOCKED')) {
    return <Shield className={`${className} text-amber-500`} />;
  }
  return <FileText className={`${className} text-slate-400`} />;
}

// ============================================================================
// FORMATTING FUNCTIONS
// ============================================================================

function formatEventType(eventType: string): string {
  return eventType
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, l => l.toUpperCase());
}

function formatActor(actor: ActorType): string {
  switch (actor) {
    case 'user': return 'User';
    case 'system': return 'System';
    case 'agent': return 'Agent';
    default: return actor;
  }
}
