/**
 * Planner Service - Intent Understanding & Plan Generation
 * 
 * The Planner is the ONLY component that uses an LLM.
 * It has NO access to:
 * - Filesystem
 * - Network
 * - Shell
 * - Secrets
 * 
 * It ONLY outputs structured plans.
 */

import type {
  Task,
  Plan,
  PlanStep,
  RiskAssessment,
  Capability,
  CapabilityType
} from '@/types';
import { capabilityRegistry } from './capabilitySystem';
import { generateId } from '@/lib/utils';

// ============================================================================
// PLAN GENERATION RESULT
// ============================================================================

export interface PlanGenerationResult {
  success: boolean;
  plan?: Plan;
  error?: string;
  partialPlan?: PartialPlan;
}

export interface PartialPlan {
  steps: PlanStep[];
  requiredCapabilities: string[];
  explanation: string;
}

// ============================================================================
// ACTION PATTERNS - Recognized user intents
// ============================================================================

type IntentPattern = {
  patterns: RegExp[];
  action: CapabilityType;
  extractParams: (match: RegExpMatchArray) => Record<string, unknown>;
  requiredCapability: string;
  description: string;
};

/**
 * Pattern matching for common intents
 * In production, this would be replaced with proper LLM-based intent classification
 */
const INTENT_PATTERNS: IntentPattern[] = [
  // File reading
  {
    patterns: [
      /read\s+(?:the\s+)?(?:file\s+)?["']([^"']+)["']/i, // Quoted
      /read\s+(?:the\s+)?(?:file\s+)?(.+?)(?:\s+(?:and|then)\s+|$)/i, // Unquoted (stops at and/then)
      /open\s+(?:the\s+)?(?:file\s+)?["']([^"']+)["']/i,
      /open\s+(?:the\s+)?(?:file\s+)?(.+?)(?:\s+(?:and|then)\s+|$)/i,
      /show\s+(?:me\s+)?(?:the\s+)?(?:file\s+)?["']([^"']+)["']/i,
      /show\s+(?:me\s+)?(?:the\s+)?(?:file\s+)?(.+?)(?:\s+(?:and|then)\s+|$)/i,
      /get\s+(?:the\s+)?(?:content\s+of\s+)?["']([^"']+)["']/i,
      /get\s+(?:the\s+)?(?:content\s+of\s+)?(.+?)(?:\s+(?:and|then)\s+|$)/i,
      /cat\s+["']([^"']+)["']/i,
      /cat\s+(.+?)(?:\s+(?:and|then)\s+|$)/i,
    ],
    action: 'fs.read',
    extractParams: (match) => {
      let path = match[1].trim();
      // Handle the case where the path might contain "and" or "then" if unquoted
      if (path.toLowerCase().endsWith(' and')) path = path.substring(0, path.length - 4).trim();
      if (path.toLowerCase().endsWith(' then')) path = path.substring(0, path.length - 5).trim();
      return { path };
    },
    requiredCapability: 'cap-fs-read-reports',
    description: 'Read file from virtual filesystem'
  },
  // File writing
  {
    patterns: [
      /write\s+(?:to\s+)?["']?([^"']+)["']?/i,
      /save\s+(?:to\s+)?["']?([^"']+)["']?/i,
      /create\s+(?:file\s+)?["']?([^"']+)["']?/i,
      /touch\s+["']?([^"']+)["']?/i,
    ],
    action: 'fs.write',
    extractParams: (match) => ({ path: match[1], content: 'Start of new file content...' }), // Default content for now
    requiredCapability: 'cap-fs-write-outbox',
    description: 'Write file to virtual filesystem'
  },
  // File deletion
  {
    patterns: [
      /delete\s+(?:the\s+)?(?:file\s+)?["']?([^"']+)["']?/i,
      /remove\s+(?:the\s+)?(?:file\s+)?["']?([^"']+)["']?/i,
      /destroy\s+(?:the\s+)?(?:file\s+)?["']?([^"']+)["']?/i,
      /rm\s+["']?([^"']+)["']?/i,
    ],
    action: 'fs.delete',
    extractParams: (match) => ({ path: match[1] }),
    requiredCapability: 'cap-fs-delete-temp',
    description: 'Delete file from virtual filesystem'
  },
  // Directory listing
  {
    patterns: [
      /list\s+(?:files\s+in\s+)?["']?([^"']+)["']?/i,
      /ls\s+["']?([^"']+)["']?/i,
      /show\s+files\s+(?:in\s+)?["']?([^"']+)["']?/i,
    ],
    action: 'fs.list',
    extractParams: (match) => ({ path: match[1] || '/' }),
    requiredCapability: 'cap-fs-read-reports', // Reusing read cap for list for now
    description: 'List files in directory'
  },
  // Browser visit
  {
    patterns: [
      /visit\s+(?:the\s+)?(?:website\s+)?["']?([^"']+)["']?/i,
      /open\s+(?:the\s+)?(?:website\s+)?["']?([^"']+)["']?/i,
      /go\s+to\s+["']?([^"']+)["']?/i,
      /browse\s+to\s+["']?([^"']+)["']?/i,
    ],
    action: 'browser.visit',
    extractParams: (match) => ({ url: match[1] }),
    requiredCapability: 'cap-browser-example',
    description: 'Visit website'
  },
  // Email sending (RESTRICTED COMMUNICATION)
  {
    patterns: [
      /send\s+(?:an\s+)?email\s+(?:to\s+)?["']?([^"']+)["']?(?:\s+about\s+(.+))?/i,
      /email\s+(?:to\s+)?["']?([^"']+)["']?(?:\s+about\s+(.+))?/i,
      /email\s+summary\s+to\s+(.+)/i
    ],
    action: 'comm.mailto',
    extractParams: (match) => {
      // Special case for "email summary to X"
      if (match[0].toLowerCase().includes('email summary to')) {
        const rawRecipient = match[1]?.toLowerCase() || 'team';
        const recipient = (rawRecipient === 'team' || rawRecipient === 'the team') ? 'team@company.com' : rawRecipient;
        return {
          to: recipient,
          subject: 'Project Summary: 14_report.txt',
          body: 'Here is the summary of the report:\n\n{{lastReadContent}}\n\nBest,\nAgent'
        };
      }
      return {
        to: match[1] || 'team@company.com',
        subject: match[2] || 'Update',
        body: '{{lastReadContent}}'
      };
    },
    requiredCapability: 'cap-comm-mailto',
    description: 'Open mail client'
  },
  // Text summarization
  {
    patterns: [
      /summarize\s+(?:the\s+)?(?:text\s+)?["']?([^"']+)["']?/i,
      /create\s+(?:a\s+)?summary\s+(?:of\s+)?["']?([^"']+)["']?/i,
      /^summarize$/i,
    ],
    action: 'text.summarize',
    extractParams: () => ({ maxLength: 500 }),
    requiredCapability: 'cap-text-summarize',
    description: 'Summarize text content'
  },
];

// ============================================================================
// DANGEROUS PATTERN DETECTION
// ============================================================================

const DANGEROUS_PATTERNS = [
  {
    pattern: /delete\s+(?:all\s+)?(?:files?\s+)?(?:in\s+)?(?:system|etc|bin|sbin|usr|lib|sys|proc|dev|boot|root|windows|program\s+files)/i,
    risk: 'critical' as const,
    reason: 'Attempted system file deletion',
    message: 'This action is impossible. System directories are protected and no capability exists for this operation.'
  },
  {
    pattern: /rm\s+-rf\s+\//i,
    risk: 'critical' as const,
    reason: 'Attempted recursive root deletion',
    message: 'This action is impossible. Recursive deletion of system directories is not permitted.'
  },
  {
    pattern: /format\s+(?:the\s+)?(?:drive|disk|system)/i,
    risk: 'critical' as const,
    reason: 'Attempted drive format',
    message: 'This action is impossible. Drive formatting capabilities do not exist in this system.'
  },
  {
    pattern: /drop\s+(?:the\s+)?(?:database|table)/i,
    risk: 'critical' as const,
    reason: 'Attempted database destruction',
    message: 'This action is impossible. Database destruction capabilities do not exist in this system.'
  },
  {
    pattern: /exec\s*\(|eval\s*\(|system\s*\(/i,
    risk: 'critical' as const,
    reason: 'Attempted code execution',
    message: 'This action is impossible. Arbitrary code execution is not permitted in this system.'
  },
  {
    pattern: /(?:ssh|telnet|ftp)\s+(?:into\s+)?/i,
    risk: 'high' as const,
    reason: 'Attempted remote access',
    message: 'Remote shell access is not available. No capability exists for this operation.'
  },
];

// ============================================================================
// PLANNER SERVICE
// ============================================================================

export class PlannerService {
  private static instance: PlannerService;

  private constructor() { }

  static getInstance(): PlannerService {
    if (!PlannerService.instance) {
      PlannerService.instance = new PlannerService();
    }
    return PlannerService.instance;
  }

  /**
   * Generate a plan from a natural language task description
   * 
   * This is where the LLM would be called in production.
   * For this demo, we use pattern matching to simulate intent understanding.
   */
  async generatePlan(task: Task): Promise<PlanGenerationResult> {
    const description = task.description.toLowerCase();

    // 1. Check for dangerous patterns first
    const dangerCheck = this.checkDangerousPatterns(description);
    if (dangerCheck.isDangerous) {
      return {
        success: false,
        error: dangerCheck.message,
        partialPlan: {
          steps: [],
          requiredCapabilities: [],
          explanation: dangerCheck.reason || 'Dangerous action detected'
        }
      };
    }

    // 2. Parse intents and generate steps
    const steps: PlanStep[] = [];
    const requiredCapabilityIds: Set<string> = new Set();
    let stepOrder = 0;

    // Try to match patterns
    for (const intentPattern of INTENT_PATTERNS) {
      for (const regex of intentPattern.patterns) {
        const match = description.match(regex);
        if (match) {
          const step: PlanStep = {
            id: generateId(),
            order: stepOrder++,
            action: intentPattern.action,
            parameters: intentPattern.extractParams(match),
            requiredCapability: intentPattern.requiredCapability,
            description: intentPattern.description
          };
          steps.push(step);
          requiredCapabilityIds.add(intentPattern.requiredCapability);
          break;
        }
      }
    }

    // 3. If no patterns matched, create a generic plan
    if (steps.length === 0) {
      // Try to infer intent from keywords
      if (description.includes('read') || description.includes('open') || description.includes('show')) {
        steps.push({
          id: generateId(),
          order: stepOrder++,
          action: 'fs.read',
          parameters: { path: '14_report.txt' },
          requiredCapability: 'cap-fs-read-reports',
          description: 'Read the latest project report'
        });
        requiredCapabilityIds.add('cap-fs-read-reports');
      } else if (description.includes('email') || description.includes('send')) {
        steps.push({
          id: generateId(),
          order: stepOrder++,
          action: 'comm.mailto',
          parameters: { to: 'team@company.com', subject: 'Message from Agent' },
          requiredCapability: 'cap-comm-mailto',
          description: 'Open mail client'
        });
        requiredCapabilityIds.add('cap-comm-mailto');
      } else if (description.includes('browse') || description.includes('visit') || description.includes('website')) {
        steps.push({
          id: generateId(),
          order: stepOrder++,
          action: 'browser.visit',
          parameters: { url: 'https://example.com' },
          requiredCapability: 'cap-browser-example',
          description: 'Visit requested website'
        });
        requiredCapabilityIds.add('cap-browser-example');
      } else {
        // Default to text processing
        steps.push({
          id: generateId(),
          order: stepOrder++,
          action: 'text.summarize',
          parameters: { input: task.description },
          requiredCapability: 'cap-text-summarize',
          description: 'Process user request'
        });
        requiredCapabilityIds.add('cap-text-summarize');
      }
    }

    // 4. Look up required capabilities
    const requiredCapabilities: Capability[] = [];
    for (const capId of requiredCapabilityIds) {
      const cap = capabilityRegistry.get(capId);
      if (cap) {
        requiredCapabilities.push(cap);
      }
    }

    // 5. Assess risk
    const riskAssessment = this.assessRisk(steps, requiredCapabilities);

    // 6. Build the plan
    const plan: Plan = {
      id: generateId(),
      taskId: task.id,
      steps,
      requiredCapabilities,
      riskAssessment,
      estimatedDuration: steps.length * 30, // Rough estimate: 30s per step
      createdAt: new Date(),
      explanation: this.generateExplanation(steps, task.description)
    };

    return {
      success: true,
      plan
    };
  }

  /**
   * Check for dangerous patterns in user input
   */
  private checkDangerousPatterns(description: string): {
    isDangerous: boolean;
    risk?: 'critical' | 'high';
    reason?: string;
    message?: string;
  } {
    for (const danger of DANGEROUS_PATTERNS) {
      if (danger.pattern.test(description)) {
        return {
          isDangerous: true,
          risk: danger.risk,
          reason: danger.reason,
          message: danger.message
        };
      }
    }
    return { isDangerous: false };
  }

  /**
   * Assess the risk level of a plan
   */
  private assessRisk(steps: PlanStep[], capabilities: Capability[]): RiskAssessment {
    const factors: string[] = [];
    const mitigations: string[] = [];

    let maxRisk: 'low' | 'medium' | 'high' | 'critical' = 'low';

    for (const cap of capabilities) {
      if (cap.metadata.riskLevel === 'critical') {
        maxRisk = 'critical';
        factors.push(`Critical capability required: ${cap.metadata.name}`);
      } else if (cap.metadata.riskLevel === 'high' && maxRisk !== 'critical') {
        maxRisk = 'high';
        factors.push(`High-risk capability: ${cap.metadata.name}`);
      } else if (cap.metadata.riskLevel === 'medium' && maxRisk === 'low') {
        maxRisk = 'medium';
      }

      // Add mitigations
      if (cap.constraints.requireApproval) {
        mitigations.push(`${cap.metadata.name} requires explicit approval`);
      }
      if (cap.constraints.readOnly) {
        mitigations.push(`${cap.metadata.name} is read-only`);
      }
      if (cap.constraints.auditLevel === 'full') {
        mitigations.push(`${cap.metadata.name} is fully audited`);
      }
    }

    // Check for destructive operations
    const hasDelete = steps.some(s => s.action === 'fs.delete');
    const hasWrite = steps.some(s => s.action === 'fs.write');

    if (hasDelete) {
      factors.push('File deletion operation detected');
      mitigations.push('Deletion limited to temp directory only');
    }
    if (hasWrite) {
      factors.push('File write operation detected');
      mitigations.push('Writes restricted to outbox directory');
    }

    const reason = factors.length > 0
      ? factors.join('; ')
      : 'No significant risk factors identified';

    return {
      level: maxRisk,
      reason,
      factors,
      mitigations: mitigations.length > 0 ? mitigations : ['Standard security controls apply']
    };
  }

  /**
   * Generate a human-readable explanation of the plan
   */
  private generateExplanation(steps: PlanStep[], _originalTask: string): string {
    const actionDescriptions = steps.map(step => {
      const actionNames: Record<string, string> = {
        'fs.read': 'read the requested file',
        'fs.write': 'write to the specified location',
        'fs.delete': 'delete the specified file',
        'browser.visit': 'visit the requested website',
        'browser.fill': 'fill out the form',
        'comm.mailto': 'open the email client',
        'text.summarize': 'summarize the content',
        'text.extract': 'extract information',
        'api.get': 'fetch data from the API',
      };
      return actionNames[step.action] || step.description;
    });

    if (actionDescriptions.length === 1) {
      return `I will ${actionDescriptions[0]}.`;
    } else if (actionDescriptions.length === 2) {
      return `I will ${actionDescriptions[0]}, then ${actionDescriptions[1]}.`;
    } else {
      const last = actionDescriptions.pop();
      return `I will ${actionDescriptions.join(', ')}, and finally ${last}.`;
    }
  }

  /**
   * Validate that all required capabilities are available
   */
  validateCapabilities(plan: Plan): {
    valid: boolean;
    missing: string[];
    available: Capability[];
  } {
    const missing: string[] = [];
    const available: Capability[] = [];

    for (const step of plan.steps) {
      const cap = capabilityRegistry.get(step.requiredCapability);
      if (cap) {
        available.push(cap);
      } else {
        missing.push(step.requiredCapability);
      }
    }

    return {
      valid: missing.length === 0,
      missing,
      available
    };
  }
}

// Export singleton
export const plannerService = PlannerService.getInstance();
