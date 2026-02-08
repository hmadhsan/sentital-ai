/**
 * Secure Executor Service - Deterministic Action Execution
 * 
 * The Executor is a "dumb" component that:
 * 1. Receives pre-approved actions
 * 2. Verifies capabilities at runtime (CRITICAL)
 * 3. Executes actions in sandboxes
 * 4. Logs everything
 * 
 * It NEVER executes without capability verification.
 */

import type {
  Plan,
  PlanStep,
  Execution,
  StepResult,
  ActionResult,
  Action
} from '@/types';
import { capabilityEnforcer } from './capabilitySystem';
import { auditService } from './auditService';
import { generateId } from '@/lib/utils';
import { logger } from '@/lib/logger';
import { config } from '@/config';

// ============================================================================
// EXECUTION EVENTS
// ============================================================================

export type ExecutionEventType =
  | 'started'
  | 'step_start'
  | 'step_complete'
  | 'step_failed'
  | 'blocked'
  | 'completed'
  | 'cancelled'
  | 'error';

export interface ExecutionEvent {
  type: ExecutionEventType;
  executionId: string;
  stepId?: string;
  stepIndex?: number;
  message?: string;
  timestamp: Date;
}

export type ExecutionEventHandler = (event: ExecutionEvent) => void;

// ============================================================================
// SANDBOX SIMULATION
// ============================================================================

/**
 * Simulated sandbox environments for different action types
 * In production, these would be actual containers/jails
 */
/**
 * Bridge Executor - Executes actions on the host machine via Bridge API
 */
class SandboxRunner {
  private readonly BRIDGE_API = config.fsApi();

  /**
  * Shared context for multi-step plans
  */
  private context: Record<string, string> = {
    lastReadContent: '',
    lastFileRead: ''
  };

  /**
   * Execute filesystem operations via Bridge API
   */
  async runFsAction(action: string, params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();

    try {
      let endpoint = '';
      let body = {};

      switch (action) {
        case 'fs.read':
          endpoint = '/read';
          body = { path: params.path };
          break;
        case 'fs.write':
          endpoint = '/write';
          body = { path: params.path, content: params.content };
          break;
        case 'fs.delete':
          endpoint = '/delete';
          body = { path: params.path };
          break;
        case 'fs.list':
          endpoint = '/list';
          body = { path: params.path };
          break;
        default:
          throw new Error(`Unknown filesystem action: ${action}`);
      }

      logger.debug('[BridgeExecutor] Sending', action, endpoint, body);

      const response = await fetch(`${this.BRIDGE_API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      logger.debug('[BridgeExecutor] Response status:', response.status);
      const data = await response.json();

      if (!response.ok) {
        logger.error('[BridgeExecutor] Error:', data);
        throw new Error(data.error || 'Bridge API Error');
      }

      // Transform Bridge API response to standard ActionResult
      // For fs.list, the bridge returns { files: string[] }
      // For fs.read, { content: string, size: number }
      // For fs.write, { bytesWritten: number }
      // For fs.delete, { deleted: true }

      // Context Update: Save content if read
      if (action === 'fs.read' && data.success && data.content) {
        this.context.lastReadContent = data.content;
        this.context.lastFileRead = params.path as string;
      }

      return {
        success: true,
        output: {
          ...data,
          path: params.path // Ensure path is included in output
        },
        executionTime: Date.now() - startTime,
        timestamp: new Date()
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Bridge Connection Failed',
        executionTime: Date.now() - startTime,
        timestamp: new Date()
      };
    }
  }

  /**
   * Simulate browser operations (Still simulated for now)
   */
  async runBrowserAction(action: string, params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();
    await this.delay(800 + Math.random() * 1000);

    try {
      switch (action) {
        case 'browser.visit': {
          const url = params.url as string;
          return {
            success: true,
            output: {
              url,
              title: 'External Site',
              status: 200,
              content: `<html><body><h1>Visited ${url}</h1><p>Processed via Bridge.</p></body></html>`,
              timestamp: new Date().toISOString()
            },
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
        }
        case 'browser.screenshot':
          return {
            success: true,
            output: { format: 'png', size: 124500, url: params.url, timestamp: new Date().toISOString() },
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
        case 'browser.fill':
          return {
            success: true,
            output: { formFilled: true, fields: params.fields || {}, timestamp: new Date().toISOString() },
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
        default:
          return {
            success: false,
            error: `Unknown browser action: ${action}`,
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown Browser error',
        executionTime: Date.now() - startTime,
        timestamp: new Date()
      };
    }
  }

  /**
   * Execute communication operations (mailto) via Bridge API
   */
  async runCommAction(action: string, params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();
    await this.delay(500);

    try {
      if (action === 'comm.mailto') {
        const to = params.to as string;
        const subject = params.subject as string || 'No Subject';
        let body = params.body as string || '';

        // Context Replacement: Inject last read content
        if (body.includes('{{lastReadContent}}')) {
          body = body.replace('{{lastReadContent}}', this.context.lastReadContent || '[No content available from previous steps]');
        }

        try {
          logger.debug('[BridgeExecutor] Opening mail client via bridge:', to);

          const bridgeBase = config.commApi();
          const response = await fetch(`${bridgeBase}/mailto`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to, subject, body })
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Bridge communication failure');
          }

          return {
            success: true,
            output: {
              messageId: 'user-client-opened',
              to,
              subject,
              status: 'client-opened',
              timestamp: new Date().toISOString()
            },
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
        } catch (err) {
          logger.error('[BridgeExecutor] Failed to open mail client', err);
          return {
            success: false,
            error: 'Failed to open mail client: ' + (err instanceof Error ? err.message : String(err)),
            executionTime: Date.now() - startTime,
            timestamp: new Date()
          };
        }
      }
      return { success: false, error: `Unknown comm action: ${action}`, executionTime: 0, timestamp: new Date() };
    } catch (error) {
      return { success: false, error: 'Communication failed', executionTime: 0, timestamp: new Date() };
    }
  }

  /**
   * Simulate text operations
   */
  async runTextAction(_action: string, _params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();
    await this.delay(300);
    return {
      success: true,
      output: { summary: 'Text processed successfully', timestamp: new Date().toISOString() },
      executionTime: Date.now() - startTime,
      timestamp: new Date()
    };
  }

  /**
   * Simulate API operations
   */
  async runApiAction(_action: string, _params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();
    await this.delay(300);
    return {
      success: true,
      output: { status: 200, data: { message: 'API Call Success' }, timestamp: new Date().toISOString() },
      executionTime: Date.now() - startTime,
      timestamp: new Date()
    };
  }

  /**
   * Execute shell commands via Bridge API
   */
  async runShellAction(_action: string, _params: Record<string, unknown>): Promise<ActionResult> {
    const startTime = Date.now();
    return {
      success: false,
      error: 'Shell execution is strictly forbidden by system architecture.',
      executionTime: Date.now() - startTime,
      timestamp: new Date()
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// EXECUTOR SERVICE
// ============================================================================

export class ExecutorService {
  private static instance: ExecutorService;
  private executions: Map<string, Execution> = new Map();
  private plans: Map<string, Plan> = new Map(); // Store plans for execution
  private eventHandlers: ExecutionEventHandler[] = [];
  private sandbox: SandboxRunner;
  private runningExecutions: Map<string, boolean> = new Map();

  private constructor() {
    this.sandbox = new SandboxRunner();
  }

  static getInstance(): ExecutorService {
    if (!ExecutorService.instance) {
      ExecutorService.instance = new ExecutorService();
    }
    return ExecutorService.instance;
  }

  /**
   * Subscribe to execution events
   */
  onEvent(handler: ExecutionEventHandler): () => void {
    this.eventHandlers.push(handler);
    return () => {
      const index = this.eventHandlers.indexOf(handler);
      if (index > -1) {
        this.eventHandlers.splice(index, 1);
      }
    };
  }

  /**
   * Emit an execution event
   */
  private emitEvent(event: ExecutionEvent): void {
    for (const handler of this.eventHandlers) {
      handler(event);
    }
  }

  /**
   * Create a new execution for a plan
   */
  createExecution(plan: Plan, taskId: string): Execution {
    const execution: Execution = {
      id: generateId(),
      planId: plan.id,
      taskId,
      status: 'pending',
      currentStepIndex: 0,
      stepResults: plan.steps.map(step => ({
        stepId: step.id,
        status: 'pending'
      })),
      startedAt: new Date()
    };

    this.executions.set(execution.id, execution);
    this.plans.set(plan.id, plan); // Store the plan for later use
    return execution;
  }

  /**
   * Get an execution by ID
   */
  getExecution(id: string): Execution | undefined {
    return this.executions.get(id);
  }

  /**
   * Get all executions
   */
  getAllExecutions(): Execution[] {
    return Array.from(this.executions.values());
  }

  /**
   * Execute a plan
   * 
   * CRITICAL: Every step is verified against capabilities before execution
   */
  async execute(executionId: string): Promise<Execution> {
    const execution = this.executions.get(executionId);
    if (!execution) {
      throw new Error(`Execution ${executionId} not found`);
    }

    // Mark as running
    execution.status = 'running';
    this.runningExecutions.set(executionId, true);

    // Emit started event
    this.emitEvent({
      type: 'started',
      executionId,
      timestamp: new Date()
    });

    // Log execution start
    await auditService.log({
      eventType: 'EXECUTION_STARTED',
      executionId,
      taskId: execution.taskId,
      actor: 'system',
      details: { planId: execution.planId }
    });

    // Get the plan (in production, fetch from database)
    // For demo, we'll reconstruct from execution

    try {
      // Execute each step
      for (let i = 0; i < execution.stepResults.length; i++) {
        // Check if execution was cancelled
        if (!this.runningExecutions.get(executionId)) {
          execution.status = 'cancelled';
          await auditService.log({
            eventType: 'EXECUTION_CANCELLED',
            executionId,
            taskId: execution.taskId,
            actor: 'user',
            details: { reason: 'User cancelled' }
          });
          return execution;
        }

        execution.currentStepIndex = i;
        const stepResult = execution.stepResults[i];

        // Get the plan to retrieve actual step details
        const plan = this.plans.get(execution.planId);
        if (!plan) {
          throw new Error(`Plan ${execution.planId} not found for execution`);
        }

        const step = plan.steps[i];
        if (!step) {
          throw new Error(`Step ${i} not found in plan`);
        }

        // Execute the step for real via Bridge API
        logger.debug('[Executor] Running step', i, step.action, step.parameters);
        const realStepResult = await this.executeStep(step, executionId);

        // Copy results to execution tracking
        stepResult.status = realStepResult.status;
        stepResult.startedAt = realStepResult.startedAt;
        stepResult.completedAt = realStepResult.completedAt;
        stepResult.result = realStepResult.result;

        // If step failed or was blocked, stop execution (executeStep already emitted and logged)
        if (stepResult.status === 'failed' || stepResult.status === 'blocked') {
          execution.status = 'failed';
          execution.error = stepResult.result?.error || 'Step failed';
          execution.completedAt = new Date();
          this.runningExecutions.delete(executionId);
          return execution;
        }

        // Emit step complete event
        this.emitEvent({
          type: 'step_complete',
          executionId,
          stepId: stepResult.stepId,
          stepIndex: i,
          timestamp: new Date()
        });
      }

      execution.status = 'completed';
      execution.completedAt = new Date();

      // Emit completed event
      this.emitEvent({
        type: 'completed',
        executionId,
        timestamp: new Date()
      });

      // Log completion
      await auditService.log({
        eventType: 'EXECUTION_COMPLETE',
        executionId,
        taskId: execution.taskId,
        actor: 'system',
        details: { success: true }
      });

    } catch (error) {
      execution.status = 'failed';
      execution.error = error instanceof Error ? error.message : 'Unknown error';

      // Emit error event
      this.emitEvent({
        type: 'error',
        executionId,
        message: execution.error,
        timestamp: new Date()
      });

      // Log failure
      await auditService.log({
        eventType: 'EXECUTION_STEP_FAILED',
        executionId,
        taskId: execution.taskId,
        actor: 'system',
        details: { error: execution.error }
      });
    }

    this.runningExecutions.delete(executionId);
    return execution;
  }

  /**
   * Execute a single step with full capability verification
   */
  async executeStep(step: PlanStep, executionId: string): Promise<StepResult> {
    const stepResult: StepResult = {
      stepId: step.id,
      status: 'running',
      startedAt: new Date()
    };

    // Emit step start event
    this.emitEvent({
      type: 'step_start',
      executionId,
      stepId: step.id,
      timestamp: new Date()
    });

    // Log step start
    await auditService.log({
      eventType: 'EXECUTION_STEP_START',
      executionId,
      stepId: step.id,
      actor: 'system',
      details: { action: step.action, parameters: step.parameters }
    });

    try {
      // ======================================================================
      // CRITICAL: CAPABILITY CHECK
      // ======================================================================
      const action: Action = {
        id: generateId(),
        type: step.action,
        resource: this.extractResource(step),
        parameters: step.parameters
      };

      const checkResult = capabilityEnforcer.check(action, step.requiredCapability);

      if (!checkResult.allowed) {
        stepResult.status = 'blocked';
        stepResult.result = {
          success: false,
          error: `Capability denied: ${checkResult.reason}`,
          executionTime: 0,
          timestamp: new Date()
        };

        // Emit blocked event
        this.emitEvent({
          type: 'blocked',
          executionId,
          stepId: step.id,
          message: checkResult.reason,
          timestamp: new Date()
        });

        // Log block
        await auditService.log({
          eventType: 'EXECUTION_BLOCKED',
          executionId,
          stepId: step.id,
          actor: 'system',
          details: { reason: checkResult.reason }
        });

        return stepResult;
      }

      // ======================================================================
      // EXECUTE IN SANDBOX
      // ======================================================================
      const result = await this.runInSandbox(step);

      stepResult.result = result;
      stepResult.status = result.success ? 'completed' : 'failed';
      stepResult.completedAt = new Date();

      // Emit step complete event
      this.emitEvent({
        type: result.success ? 'step_complete' : 'step_failed',
        executionId,
        stepId: step.id,
        message: result.error,
        timestamp: new Date()
      });

      // Log step completion
      await auditService.log({
        eventType: result.success ? 'EXECUTION_STEP_COMPLETE' : 'EXECUTION_STEP_FAILED',
        executionId,
        stepId: step.id,
        actor: 'system',
        details: { success: result.success, error: result.error }
      });

    } catch (error) {
      stepResult.status = 'failed';
      stepResult.result = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTime: 0,
        timestamp: new Date()
      };
      stepResult.completedAt = new Date();

      // Emit error event
      this.emitEvent({
        type: 'step_failed',
        executionId,
        stepId: step.id,
        message: stepResult.result.error,
        timestamp: new Date()
      });
    }

    return stepResult;
  }

  /**
   * Run an action in the appropriate sandbox
   */
  private async runInSandbox(step: PlanStep): Promise<ActionResult> {
    const actionType = step.action.split('.')[0];

    switch (actionType) {
      case 'fs':
        return this.sandbox.runFsAction(step.action, step.parameters);

      case 'browser':
        return this.sandbox.runBrowserAction(step.action, step.parameters);

      case 'email':
      case 'comm':
        return this.sandbox.runCommAction(step.action, step.parameters);

      case 'text':
        return this.sandbox.runTextAction(step.action, step.parameters);

      case 'api':
        return this.sandbox.runApiAction(step.action, step.parameters);

      default:
        return {
          success: false,
          error: `Unknown action type: ${actionType}`,
          executionTime: 0,
          timestamp: new Date()
        };
    }
  }

  /**
   * Extract resource from step parameters for capability checking
   */
  private extractResource(step: PlanStep): string {
    const params = step.parameters;

    if (params.path) return params.path as string;
    if (params.url) return params.url as string;
    if (params.to) return params.to as string;
    if (params.command) return '*'; // Shell commands target the system (*)

    return '*';
  }

  /**
   * Cancel an execution
   */
  cancel(executionId: string): boolean {
    return this.runningExecutions.delete(executionId);
  }
}

// Export singleton
export const executorService = ExecutorService.getInstance();
