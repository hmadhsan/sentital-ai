/**
 * Core Type Definitions for Secure AI Agent System
 * 
 * This file defines all the data models for the capability-based
 * security architecture.
 */

// ============================================================================
// CAPABILITY SYSTEM
// ============================================================================

export type CapabilityType =
  | 'fs.read'
  | 'fs.write'
  | 'fs.delete'
  | 'fs.list'
  | 'browser.visit'
  | 'browser.fill'
  | 'browser.click'
  | 'browser.screenshot'
  | 'api.get'
  | 'api.post'
  | 'api.put'
  | 'api.delete'
  | 'text.summarize'
  | 'text.extract'
  | 'comm.mailto';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type CapabilityCategory = 'filesystem' | 'network' | 'communication' | 'system' | 'text';

export interface TimeConstraints {
  grantedAt: Date;
  expiresAt: Date;
  maxUses?: number;
  usesRemaining?: number;
}

export interface CapabilityConstraints {
  timeLimit?: TimeConstraints;
  readOnly?: boolean;
  requireApproval?: boolean;
  auditLevel: 'basic' | 'detailed' | 'full';
}

export interface CapabilityMetadata {
  name: string;
  description: string;
  riskLevel: RiskLevel;
  category: CapabilityCategory;
  icon?: string;
}

export interface Capability {
  id: string;
  type: CapabilityType;
  resource: string;
  actions: CapabilityType[];
  constraints: CapabilityConstraints;
  metadata: CapabilityMetadata;
  grantedBy: string;
  grantReason?: string;
}

// ============================================================================
// ACTION SYSTEM
// ============================================================================

export type ActionType = CapabilityType;

export interface Action {
  id: string;
  type: ActionType;
  resource: string;
  parameters: Record<string, unknown>;
}

export interface ActionResult {
  success: boolean;
  output?: unknown;
  error?: string;
  executionTime: number;
  timestamp: Date;
}

// ============================================================================
// PLAN SYSTEM
// ============================================================================

export interface PlanStep {
  id: string;
  order: number;
  action: ActionType;
  parameters: Record<string, unknown>;
  requiredCapability: string; // Capability ID
  description: string;
  estimatedDuration?: number;
  dependencies?: string[]; // Step IDs this step depends on
}

export interface RiskAssessment {
  level: RiskLevel;
  reason: string;
  factors: string[];
  mitigations: string[];
}

export interface Plan {
  id: string;
  taskId: string;
  steps: PlanStep[];
  requiredCapabilities: Capability[];
  riskAssessment: RiskAssessment;
  estimatedDuration: number;
  createdAt: Date;
  explanation: string; // Human-readable explanation of the plan
}

// ============================================================================
// TASK SYSTEM
// ============================================================================

export type TaskStatus =
  | 'created'
  | 'planning'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Task {
  id: string;
  userId: string;
  description: string;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
  planId?: string;
  executionId?: string;
}

// ============================================================================
// EXECUTION SYSTEM
// ============================================================================

export type ExecutionStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'blocked'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type StepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'blocked'
  | 'skipped';

export interface StepResult {
  stepId: string;
  status: StepStatus;
  result?: ActionResult;
  startedAt?: Date;
  completedAt?: Date;
}

export interface Execution {
  id: string;
  planId: string;
  taskId: string;
  status: ExecutionStatus;
  currentStepIndex: number;
  stepResults: StepResult[];
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}

// ============================================================================
// AUDIT SYSTEM
// ============================================================================

export type AuditEventType =
  | 'TASK_CREATED'
  | 'PLAN_GENERATED'
  | 'CAPABILITY_REQUESTED'
  | 'CAPABILITY_GRANTED'
  | 'CAPABILITY_DENIED'
  | 'CAPABILITY_REVOKED'
  | 'EXECUTION_STARTED'
  | 'EXECUTION_STEP_START'
  | 'EXECUTION_STEP_COMPLETE'
  | 'EXECUTION_STEP_FAILED'
  | 'EXECUTION_BLOCKED'
  | 'EXECUTION_COMPLETE'
  | 'EXECUTION_CANCELLED'
  | 'SYSTEM_ERROR';

export type ActorType = 'user' | 'system' | 'agent';

export interface AuditLog {
  id: string;
  timestamp: Date;
  eventType: AuditEventType;
  taskId?: string;
  planId?: string;
  executionId?: string;
  stepId?: string;
  actor: ActorType;
  actorId?: string;
  details: Record<string, unknown>;
  integrity: string; // Hash for tamper detection
}

// ============================================================================
// APPROVAL SYSTEM
// ============================================================================

export type ApprovalDuration = 'once' | '1hour' | '1day' | '1week' | 'always';

export interface ApprovalRequest {
  id: string;
  taskId: string;
  planId: string;
  capabilities: Capability[];
  riskAssessment: RiskAssessment;
  requestedAt: Date;
  expiresAt: Date;
}

export interface ApprovalDecision {
  requestId: string;
  approved: boolean;
  duration: ApprovalDuration;
  approvedAt: Date;
  approvedBy: string;
  deniedReason?: string;
}

// ============================================================================
// UI STATE
// ============================================================================

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  autoDismiss?: boolean;
}

export interface ViewState {
  currentView: 'input' | 'review' | 'monitor' | 'audit';
  selectedTaskId?: string;
  selectedExecutionId?: string;
}

// ============================================================================
// API RESPONSES
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface CapabilityCheckResult {
  allowed: boolean;
  capability?: Capability;
  reason?: string;
}
