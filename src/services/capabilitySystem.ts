/**
 * Capability System - Core Security Infrastructure
 * 
 * This module implements the capability-based security model.
 * It is the SINGLE POINT OF ENFORCEMENT for all actions.
 * 
 * Security Invariant: No action can be executed without a valid capability.
 */

import type {
  Capability,
  CapabilityType,
  Action,
  CapabilityCheckResult,
  RiskLevel
} from '@/types';
import { logger } from '@/lib/logger';

// ============================================================================
// CAPABILITY REGISTRY - Pre-defined safe capabilities
// ============================================================================

/**
 * The Capability Registry defines which capabilities are available
 * in the system. This is a whitelist - if it's not here, it's not allowed.
 */
export class CapabilityRegistry {
  private static instance: CapabilityRegistry;
  private availableCapabilities: Map<string, Capability> = new Map();

  private constructor() {
    this.initializeDefaultCapabilities();
  }

  static getInstance(): CapabilityRegistry {
    if (!CapabilityRegistry.instance) {
      CapabilityRegistry.instance = new CapabilityRegistry();
    }
    return CapabilityRegistry.instance;
  }

  /**
   * Initialize the default set of safe capabilities
   */
  private initializeDefaultCapabilities(): void {
    // Filesystem capabilities - READ ONLY for demo data
    this.register({
      id: 'cap-fs-read-reports',
      type: 'fs.read',
      resource: '*', // Allow reading any file (backend enforces security)
      actions: ['fs.read', 'fs.list'],
      constraints: {
        readOnly: true,
        auditLevel: 'detailed'
      },
      metadata: {
        name: 'Read Reports',
        description: 'Read files in the reports directory',
        riskLevel: 'low',
        category: 'filesystem',
        icon: 'FileText'
      },
      grantedBy: 'system'
    });

    this.register({
      id: 'cap-fs-read-outbox',
      type: 'fs.read',
      resource: '*', // Allow reading any file (backend enforces security)
      actions: ['fs.read', 'fs.list'],
      constraints: {
        readOnly: true,
        auditLevel: 'detailed'
      },
      metadata: {
        name: 'Read Outbox',
        description: 'Read files in the outbox directory',
        riskLevel: 'low',
        category: 'filesystem',
        icon: 'FileText'
      },
      grantedBy: 'system'
    });

    this.register({
      id: 'cap-fs-write-outbox',
      type: 'fs.write',
      resource: '*', // Allow writing to any whitelisted path
      actions: ['fs.write', 'fs.list'],
      constraints: {
        readOnly: false,
        auditLevel: 'full'
      },
      metadata: {
        name: 'Write to C:\\data',
        description: 'Write files to the C:\\data directory',
        riskLevel: 'medium',
        category: 'filesystem',
        icon: 'FilePlus'
      },
      grantedBy: 'system'
    });

    this.register({
      id: 'cap-fs-delete-temp',
      type: 'fs.delete',
      resource: '/data/temp/*',
      actions: ['fs.delete', 'fs.list'],
      constraints: {
        readOnly: false,
        auditLevel: 'full'
      },
      metadata: {
        name: 'Delete Temp Files',
        description: 'Delete files in the temp directory',
        riskLevel: 'high',
        category: 'filesystem',
        icon: 'Trash2'
      },
      grantedBy: 'system'
    });

    // Browser capabilities
    this.register({
      id: 'cap-browser-example',
      type: 'browser.visit',
      resource: 'https://example.com/*',
      actions: ['browser.visit', 'browser.screenshot'],
      constraints: {
        readOnly: true,
        auditLevel: 'detailed'
      },
      metadata: {
        name: 'Browse Example.com',
        description: 'Visit and screenshot example.com',
        riskLevel: 'low',
        category: 'network',
        icon: 'Globe'
      },
      grantedBy: 'system'
    });

    this.register({
      id: 'cap-browser-dashboard',
      type: 'browser.visit',
      resource: 'https://dashboard.company.com/*',
      actions: ['browser.visit', 'browser.fill', 'browser.click', 'browser.screenshot'],
      constraints: {
        readOnly: false,
        requireApproval: true,
        auditLevel: 'full'
      },
      metadata: {
        name: 'Access Company Dashboard',
        description: 'Access and interact with company dashboard',
        riskLevel: 'high',
        category: 'network',
        icon: 'LayoutDashboard'
      },
      grantedBy: 'system'
    });

    // Email capabilities
    // Communication capabilities (Architecturally restricted)
    this.register({
      id: 'cap-comm-mailto',
      type: 'comm.mailto',
      resource: '*',
      actions: ['comm.mailto'],
      constraints: {
        readOnly: false,
        requireApproval: true,
        auditLevel: 'full'
      },
      metadata: {
        name: 'Email/External Link',
        description: 'Open your mail client or browser with pre-filled content',
        riskLevel: 'medium',
        category: 'communication',
        icon: 'Mail'
      },
      grantedBy: 'system'
    });

    // Text processing capabilities - always safe
    this.register({
      id: 'cap-text-summarize',
      type: 'text.summarize',
      resource: '*',
      actions: ['text.summarize', 'text.extract'],
      constraints: {
        readOnly: true,
        auditLevel: 'basic'
      },
      metadata: {
        name: 'Text Processing',
        description: 'Summarize and extract text content',
        riskLevel: 'low',
        category: 'text',
        icon: 'Text'
      },
      grantedBy: 'system'
    });

    // API capabilities
    this.register({
      id: 'cap-api-weather',
      type: 'api.get',
      resource: 'https://api.weather.com/*',
      actions: ['api.get'],
      constraints: {
        readOnly: true,
        auditLevel: 'basic'
      },
      metadata: {
        name: 'Weather API',
        description: 'Access weather API',
        riskLevel: 'low',
        category: 'network',
        icon: 'Cloud'
      },
      grantedBy: 'system'
    });

    // Generic Shell execution REMOVED (Architecturally "IMPOSSIBLE")
  }

  register(capability: Capability): void {
    this.availableCapabilities.set(capability.id, capability);
  }

  get(id: string): Capability | undefined {
    return this.availableCapabilities.get(id);
  }

  getAll(): Capability[] {
    return Array.from(this.availableCapabilities.values());
  }

  /**
   * Find capabilities that match a requested action
   */
  findMatches(actionType: CapabilityType, resource: string): Capability[] {
    return this.getAll().filter(cap => {
      // Check if action type is allowed
      if (!cap.actions.includes(actionType)) {
        return false;
      }
      // Check if resource pattern matches
      return this.matchResourcePattern(resource, cap.resource);
    });
  }

  /**
   * Check if a resource matches a capability pattern
   * Supports wildcards: * matches any sequence
   */
  private matchResourcePattern(resource: string, pattern: string): boolean {
    // Convert pattern to regex
    const regexPattern = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape special chars
      .replace(/\*/g, '.*'); // Convert * to .*

    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(resource);
  }

  /**
   * Check if a capability exists for a critical system path
   * Used to prevent dangerous operations
   */
  isSystemPath(path: string): boolean {
    const systemPaths = [
      '/etc',
      '/bin',
      '/sbin',
      '/usr/bin',
      '/usr/sbin',
      '/lib',
      '/lib64',
      '/sys',
      '/proc',
      '/dev',
      '/boot',
      '/root',
      '/var/log',
      '/var/lib',
      'C:\\Windows',
      'C:\\Program Files',
      'C:\\System',
    ];

    return systemPaths.some(sysPath =>
      path.startsWith(sysPath) || path.includes('..')
    );
  }
}

// ============================================================================
// CAPABILITY ENFORCER - Runtime security enforcement
// ============================================================================

/**
 * The CapabilityEnforcer is the SINGLE POINT OF TRUTH
 * for all capability checks. This is where security happens.
 */
export class CapabilityEnforcer {
  private static instance: CapabilityEnforcer;
  private grantedCapabilities: Map<string, Capability> = new Map();
  private registry: CapabilityRegistry;

  private constructor() {
    this.registry = CapabilityRegistry.getInstance();
  }

  static getInstance(): CapabilityEnforcer {
    if (!CapabilityEnforcer.instance) {
      CapabilityEnforcer.instance = new CapabilityEnforcer();
    }
    return CapabilityEnforcer.instance;
  }

  /**
   * Grant a capability to the system
   */
  grant(capability: Capability, grantedBy: string, reason?: string): void {
    const granted: Capability = {
      ...capability,
      grantedBy,
      grantReason: reason,
      constraints: {
        ...capability.constraints,
        timeLimit: capability.constraints.timeLimit || {
          grantedAt: new Date(),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000), // Default 1 hour
        }
      }
    };
    this.grantedCapabilities.set(capability.id, granted);
  }

  /**
   * Revoke a capability
   */
  revoke(capabilityId: string): boolean {
    return this.grantedCapabilities.delete(capabilityId);
  }

  /**
   * Revoke all capabilities
   */
  revokeAll(): void {
    this.grantedCapabilities.clear();
  }

  /**
   * Get all currently granted capabilities
   */
  getGranted(): Capability[] {
    // Filter out expired capabilities
    return Array.from(this.grantedCapabilities.values()).filter(cap => {
      return !this.isExpired(cap);
    });
  }

  /**
   * Check if a capability is expired
   */
  private isExpired(capability: Capability): boolean {
    const timeLimit = capability.constraints.timeLimit;
    if (!timeLimit) return false;

    // Check expiration time
    if (timeLimit.expiresAt < new Date()) {
      return true;
    }

    // Check use limit
    if (timeLimit.usesRemaining !== undefined && timeLimit.usesRemaining <= 0) {
      return true;
    }

    return false;
  }

  /**
   * THE CRITICAL CHECK FUNCTION
   * 
   * This is the single point of enforcement. Every action MUST go through here.
   * Returns true ONLY if:
   * 1. The capability exists in the granted set
   * 2. The capability has not expired
   * 3. The action type is allowed by the capability
   * 4. The resource matches the capability pattern
   * 5. Use limits have not been exceeded
   */
  check(action: Action, capabilityId: string): CapabilityCheckResult {
    // 1. Check if capability exists in granted set
    const capability = this.grantedCapabilities.get(capabilityId);
    if (!capability) {
      return {
        allowed: false,
        reason: `Capability ${capabilityId} not granted`
      };
    }

    // 2. Check if capability is expired
    if (this.isExpired(capability)) {
      return {
        allowed: false,
        reason: 'Capability has expired'
      };
    }

    // 3. Check if action type is allowed
    if (!capability.actions.includes(action.type)) {
      return {
        allowed: false,
        reason: `Action ${action.type} not allowed by this capability`
      };
    }

    // 4. Check resource matching
    const requestedResource = action.parameters?.path as string || action.parameters?.url as string || action.resource || '*';
    const resourcePattern = capability.resource;

    logger.debug('[CapabilityCheck] Checking resource:', requestedResource, 'against pattern:', resourcePattern);

    // Simple glob matching
    // "C:\data\*" should match "C:\data\outbox\test.txt"
    // "C:\\data\\*" should match "C:\data\outbox\test.txt"

    // Normalize slashes for comparison if OS is windows-like
    const normalizedRequest = requestedResource.replace(/\\/g, '/');
    const normalizedPattern = resourcePattern.replace(/\\/g, '/');

    const isMatch = this.matchResource(normalizedRequest, normalizedPattern);

    if (!isMatch) {
      logger.warn('[CapabilityCheck] Failed resource match');
      return { allowed: false, reason: `Resource access denied: ${requestedResource}` };
    }

    // 5. Decrement use counter if applicable
    if (capability.constraints.timeLimit?.usesRemaining !== undefined) {
      capability.constraints.timeLimit.usesRemaining--;
    }

    return {
      allowed: true,
      capability
    };
  }

  /**
   * Check if an action would be possible with any granted capability
   */
  canPerform(action: Action): CapabilityCheckResult {
    for (const [id] of this.grantedCapabilities) {
      const result = this.check(action, id);
      if (result.allowed) {
        return result;
      }
    }

    return {
      allowed: false,
      reason: 'No granted capability allows this action'
    };
  }

  /**
   * Match resource against capability pattern
   * Normalizes Windows paths to forward slashes for consistent matching
   */
  private matchResource(resource: string, pattern: string): boolean {
    // Normalize paths to use forward slashes for cross-platform matching
    const normalizedResource = resource.replace(/\\/g, '/');
    const normalizedPattern = pattern.replace(/\\/g, '/');

    logger.debug('[matchResource] resource:', normalizedResource, 'pattern:', normalizedPattern);

    // Escape regex special chars except *, then convert * to .*
    const regexPattern = normalizedPattern
      .replace(/[.+^${}()|[\]]/g, '\\$&')  // Escape special chars (NOT backslash)
      .replace(/\*/g, '.*');

    const regex = new RegExp(`^${regexPattern}$`, 'i'); // Case-insensitive for Windows
    return regex.test(normalizedResource);
  }

  /**
   * Check if a requested capability exists in the registry
   * Used to distinguish "not granted" from "not possible"
   */
  isCapabilityAvailable(capabilityId: string): boolean {
    return this.registry.get(capabilityId) !== undefined;
  }

  /**
   * Get the registry (for capability discovery)
   */
  getRegistry(): CapabilityRegistry {
    return this.registry;
  }
}

// ============================================================================
// CAPABILITY UTILITIES
// ============================================================================

/**
 * Create a time-limited capability grant
 */
export function createTimeLimitedCapability(
  capability: Capability,
  durationMs: number,
  maxUses?: number
): Capability {
  const now = new Date();
  return {
    ...capability,
    constraints: {
      ...capability.constraints,
      timeLimit: {
        grantedAt: now,
        expiresAt: new Date(now.getTime() + durationMs),
        maxUses,
        usesRemaining: maxUses
      }
    }
  };
}

/**
 * Format a capability for human-readable display
 */
export function formatCapability(capability: Capability): string {
  const actionNames: Record<string, string> = {
    'fs.read': 'Read files',
    'fs.write': 'Write files',
    'fs.delete': 'Delete files',
    'fs.list': 'List directory',
    'browser.visit': 'Visit website',
    'browser.fill': 'Fill forms',
    'browser.click': 'Click elements',
    'browser.screenshot': 'Take screenshots',
    'api.get': 'Make GET requests',
    'api.post': 'Make POST requests',
    'text.summarize': 'Summarize text',
    'text.extract': 'Extract text',
    'comm.mailto': 'Open email client'
  };

  const actionName = actionNames[capability.type] || capability.type;
  return `${actionName} in ${capability.resource}`;
}

/**
 * Get risk color for UI
 */
export function getRiskColor(risk: RiskLevel): string {
  switch (risk) {
    case 'low': return 'text-green-600 bg-green-50';
    case 'medium': return 'text-yellow-600 bg-yellow-50';
    case 'high': return 'text-orange-600 bg-orange-50';
    case 'critical': return 'text-red-600 bg-red-50';
    default: return 'text-gray-600 bg-gray-50';
  }
}

/**
 * Get risk badge variant for UI
 */
export function getRiskBadgeVariant(risk: RiskLevel): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (risk) {
    case 'low': return 'default';
    case 'medium': return 'secondary';
    case 'high': return 'outline';
    case 'critical': return 'destructive';
    default: return 'default';
  }
}

// Export singleton instances
export const capabilityRegistry = CapabilityRegistry.getInstance();
export const capabilityEnforcer = CapabilityEnforcer.getInstance();
