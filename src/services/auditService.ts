/**
 * Audit Service - Immutable Event Logging
 * 
 * Every action in the system is logged with:
 * - Timestamp
 * - Actor
 * - Action details
 * - Cryptographic integrity hash
 * 
 * The audit log is tamper-evident by design.
 */

import type { AuditLog, AuditEventType, ActorType } from '@/types';
import { generateId } from '@/lib/utils';

// ============================================================================
// AUDIT LOG ENTRY
// ============================================================================

interface AuditLogEntry extends AuditLog {
  previousHash?: string; // For blockchain-like integrity chain
}

// ============================================================================
// AUDIT SERVICE
// ============================================================================

export class AuditService {
  private static instance: AuditService;
  private logs: AuditLogEntry[] = [];
  private lastHash: string = '0'.repeat(64); // Genesis hash

  private constructor() {
    // Initialize with genesis entry
    this.logs.push({
      id: generateId(),
      timestamp: new Date(),
      eventType: 'SYSTEM_ERROR', // Using as system init marker
      actor: 'system',
      details: { message: 'Audit system initialized' },
      integrity: this.calculateHash({
        id: 'genesis',
        timestamp: new Date().toISOString(),
        eventType: 'INIT',
        actor: 'system'
      })
    });
  }

  static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  /**
   * Log an event to the audit trail
   */
  async log(params: {
    eventType: AuditEventType;
    taskId?: string;
    planId?: string;
    executionId?: string;
    stepId?: string;
    actor: ActorType;
    actorId?: string;
    details: Record<string, unknown>;
  }): Promise<AuditLog> {
    const entry: AuditLogEntry = {
      id: generateId(),
      timestamp: new Date(),
      eventType: params.eventType,
      taskId: params.taskId,
      planId: params.planId,
      executionId: params.executionId,
      stepId: params.stepId,
      actor: params.actor,
      actorId: params.actorId,
      details: this.sanitizeDetails(params.details),
      integrity: '', // Will be calculated
      previousHash: this.lastHash
    };

    // Calculate integrity hash
    entry.integrity = this.calculateHash(entry as unknown as Record<string, unknown>);
    this.lastHash = entry.integrity;

    // Store the log
    this.logs.push(entry);

    // In production, this would also:
    // - Write to immutable storage (WORM)
    // - Replicate to secure log server
    // - Alert on suspicious patterns

    return entry;
  }

  /**
   * Get all audit logs
   */
  getAllLogs(): AuditLog[] {
    return [...this.logs];
  }

  /**
   * Get logs filtered by criteria
   */
  getLogs(filters: {
    eventType?: AuditEventType;
    taskId?: string;
    executionId?: string;
    actor?: ActorType;
    startTime?: Date;
    endTime?: Date;
  }): AuditLog[] {
    return this.logs.filter(log => {
      if (filters.eventType && log.eventType !== filters.eventType) return false;
      if (filters.taskId && log.taskId !== filters.taskId) return false;
      if (filters.executionId && log.executionId !== filters.executionId) return false;
      if (filters.actor && log.actor !== filters.actor) return false;
      if (filters.startTime && log.timestamp < filters.startTime) return false;
      if (filters.endTime && log.timestamp > filters.endTime) return false;
      return true;
    });
  }

  /**
   * Get logs for a specific task
   */
  getTaskLogs(taskId: string): AuditLog[] {
    return this.logs.filter(log => log.taskId === taskId);
  }

  /**
   * Get logs for a specific execution
   */
  getExecutionLogs(executionId: string): AuditLog[] {
    return this.logs.filter(log => log.executionId === executionId);
  }

  /**
   * Verify the integrity of the audit log
   * 
   * Returns true if the log chain is intact
   */
  verifyIntegrity(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (let i = 1; i < this.logs.length; i++) {
      const current = this.logs[i];
      const previous = this.logs[i - 1];

      // Check that previousHash matches the actual previous hash
      if (current.previousHash !== previous.integrity) {
        errors.push(`Integrity break at entry ${i}: previous hash mismatch`);
      }

      // Recalculate and verify the integrity hash
      const recalculated = this.calculateHash(current as unknown as Record<string, unknown>);
      if (recalculated !== current.integrity) {
        errors.push(`Integrity break at entry ${i}: hash mismatch`);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate a hash for an audit entry
   * 
   * In production, this would use a proper cryptographic hash
   */
  private calculateHash(entry: Record<string, unknown>): string {
    // Simple hash for demo - in production use SHA-256
    const data = JSON.stringify(entry);
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(64, '0');
  }

  /**
   * Sanitize details to remove sensitive data
   */
  private sanitizeDetails(details: Record<string, unknown>): Record<string, unknown> {
    const sanitized: Record<string, unknown> = {};
    const sensitiveKeys = ['password', 'secret', 'token', 'key', 'credential', 'auth'];

    for (const [key, value] of Object.entries(details)) {
      // Check if key contains sensitive terms
      const isSensitive = sensitiveKeys.some(sensitive => 
        key.toLowerCase().includes(sensitive)
      );

      if (isSensitive) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.sanitizeDetails(value as Record<string, unknown>);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Export logs in various formats
   */
  exportLogs(format: 'json' | 'csv' | 'syslog'): string {
    switch (format) {
      case 'json':
        return JSON.stringify(this.logs, null, 2);
      
      case 'csv':
        return this.toCSV();
      
      case 'syslog':
        return this.toSyslog();
      
      default:
        return JSON.stringify(this.logs);
    }
  }

  /**
   * Convert logs to CSV format
   */
  private toCSV(): string {
    const headers = ['timestamp', 'eventType', 'actor', 'taskId', 'executionId', 'stepId', 'details', 'integrity'];
    const rows = this.logs.map(log => [
      log.timestamp.toISOString(),
      log.eventType,
      log.actor,
      log.taskId || '',
      log.executionId || '',
      log.stepId || '',
      JSON.stringify(log.details),
      log.integrity.substring(0, 16) + '...'
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  /**
   * Convert logs to syslog format
   */
  private toSyslog(): string {
    return this.logs.map(log => {
      const timestamp = log.timestamp.toISOString();
      const severity = this.getSyslogSeverity(log.eventType);
      return `<${severity}>${timestamp} secure-agent[${Math.floor(Math.random() * 10000)}]: ${log.eventType} actor=${log.actor} task=${log.taskId || 'none'} ${JSON.stringify(log.details)}`;
    }).join('\n');
  }

  /**
   * Map event types to syslog severity levels
   */
  private getSyslogSeverity(eventType: AuditEventType): number {
    // Syslog severity: 0=Emergency, 1=Alert, 2=Critical, 3=Error, 4=Warning, 5=Notice, 6=Info, 7=Debug
    switch (eventType) {
      case 'SYSTEM_ERROR':
        return 3;
      case 'CAPABILITY_DENIED':
      case 'EXECUTION_BLOCKED':
        return 4;
      case 'EXECUTION_STEP_FAILED':
        return 4;
      case 'EXECUTION_COMPLETE':
      case 'EXECUTION_STARTED':
        return 6;
      default:
        return 6;
    }
  }

  /**
   * Get statistics about the audit log
   */
  getStats(): {
    totalEvents: number;
    eventsByType: Record<string, number>;
    eventsByActor: Record<string, number>;
    timeRange: { start: Date; end: Date };
  } {
    const eventsByType: Record<string, number> = {};
    const eventsByActor: Record<string, number> = {};

    for (const log of this.logs) {
      eventsByType[log.eventType] = (eventsByType[log.eventType] || 0) + 1;
      eventsByActor[log.actor] = (eventsByActor[log.actor] || 0) + 1;
    }

    return {
      totalEvents: this.logs.length,
      eventsByType,
      eventsByActor,
      timeRange: {
        start: this.logs[0]?.timestamp || new Date(),
        end: this.logs[this.logs.length - 1]?.timestamp || new Date()
      }
    };
  }

  /**
   * Clear all logs (for testing only)
   */
  clear(): void {
    this.logs = [];
    this.lastHash = '0'.repeat(64);
  }
}

// Export singleton
export const auditService = AuditService.getInstance();
