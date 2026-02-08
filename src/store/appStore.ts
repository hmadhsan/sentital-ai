/**
 * Application Store - Central State Management
 * 
 * Manages the complete state of the secure agent system including:
 * - Tasks
 * - Plans
 * - Executions
 * - Capabilities
 * - Audit logs
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { 
  Task, 
  Plan, 
  Execution, 
  Capability,
  TaskStatus,
  ApprovalDuration 
} from '@/types';
import { plannerService } from '@/services/plannerService';
import { executorService } from '@/services/executorService';
import { auditService } from '@/services/auditService';
import { 
  capabilityEnforcer,
  createTimeLimitedCapability 
} from '@/services/capabilitySystem';
import { generateId } from '@/lib/utils';

// ============================================================================
// STORE STATE
// ============================================================================

interface AppState {
  // Tasks
  tasks: Task[];
  currentTask: Task | null;
  
  // Plans
  plans: Plan[];
  currentPlan: Plan | null;
  
  // Executions
  executions: Execution[];
  currentExecution: Execution | null;
  
  // Capabilities
  grantedCapabilities: Capability[];
  
  // UI State
  isLoading: boolean;
  error: string | null;
  currentView: 'landing' | 'input' | 'review' | 'monitor' | 'audit';
  notifications: Notification[];
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
}

// ============================================================================
// STORE ACTIONS
// ============================================================================

interface AppActions {
  // Task Management
  createTask: (description: string) => Promise<Task>;
  setCurrentTask: (task: Task | null) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  
  // Plan Management
  generatePlan: (task: Task) => Promise<Plan | null>;
  setCurrentPlan: (plan: Plan | null) => void;
  
  // Capability Management
  grantCapabilities: (capabilities: Capability[], duration: ApprovalDuration) => void;
  revokeCapability: (capabilityId: string) => void;
  revokeAllCapabilities: () => void;
  
  // Execution Management
  executePlan: (plan: Plan, task: Task) => Promise<Execution>;
  cancelExecution: (executionId: string) => void;
  setCurrentExecution: (execution: Execution | null) => void;
  
  // View Management
  setView: (view: 'landing' | 'input' | 'review' | 'monitor' | 'audit') => void;
  
  // Notifications
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  
  // Demo Scenarios
  runSecurityDemo: () => Promise<void>;
  runSafeExecutionDemo: () => Promise<void>;
  runAutoDemo: () => Promise<void>;
  
  // Reset
  reset: () => void;
}

// ============================================================================
// INITIAL STATE
// ============================================================================

const initialState: AppState = {
  tasks: [],
  currentTask: null,
  plans: [],
  currentPlan: null,
  executions: [],
  currentExecution: null,
  grantedCapabilities: [],
  isLoading: false,
  error: null,
  currentView: 'landing',
  notifications: []
};

// ============================================================================
// STORE CREATION
// ============================================================================

export const useAppStore = create<AppState & AppActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      // ======================================================================
      // TASK MANAGEMENT
      // ======================================================================
      
      createTask: async (description: string) => {
        set({ isLoading: true, error: null });
        
        try {
          const task: Task = {
            id: generateId(),
            userId: 'user-1', // Demo user
            description,
            status: 'created',
            createdAt: new Date(),
            updatedAt: new Date()
          };

          // Log task creation
          await auditService.log({
            eventType: 'TASK_CREATED',
            taskId: task.id,
            actor: 'user',
            actorId: 'user-1',
            details: { description }
          });

          set(state => ({
            tasks: [task, ...state.tasks],
            currentTask: task,
            isLoading: false
          }));

          return task;
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Failed to create task'
          });
          throw error;
        }
      },

      setCurrentTask: (task: Task | null) => {
        set({ currentTask: task });
      },

      updateTaskStatus: (taskId: string, status: TaskStatus) => {
        set((state) => ({
          tasks: state.tasks.map((t) => 
            t.id === taskId ? { ...t, status, updatedAt: new Date() } : t
          )
        }));
      },

      // ======================================================================
      // PLAN MANAGEMENT
      // ======================================================================
      
      generatePlan: async (task: Task) => {
        set({ isLoading: true, error: null });
        
        try {
          // Update task status
          get().updateTaskStatus(task.id, 'planning');
          
          const result = await plannerService.generatePlan(task);
          
          if (!result.success || !result.plan) {
            // Plan generation failed (e.g., dangerous request)
            get().updateTaskStatus(task.id, 'rejected');
            
            await auditService.log({
              eventType: 'CAPABILITY_DENIED',
              taskId: task.id,
              actor: 'system',
              details: { reason: result.error }
            });

            set({ 
              isLoading: false, 
              error: result.error || 'Failed to generate plan'
            });
            
            get().addNotification({
              type: 'error',
              title: 'Action Blocked',
              message: result.error || 'This action is not permitted'
            });
            
            return null;
          }

          const plan = result.plan;
          
          // Log plan generation
          await auditService.log({
            eventType: 'PLAN_GENERATED',
            taskId: task.id,
            planId: plan.id,
            actor: 'system',
            details: { 
              steps: plan.steps.length,
              requiredCapabilities: plan.requiredCapabilities.map(c => c.id)
            }
          });

          set((state) => ({
            plans: [plan, ...state.plans],
            currentPlan: plan,
            isLoading: false
          }));

          // Update task status
          get().updateTaskStatus(task.id, 'pending_approval');

          return plan;
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Failed to generate plan'
          });
          throw error;
        }
      },

      setCurrentPlan: (plan: Plan | null) => {
        set({ currentPlan: plan });
      },

      // ======================================================================
      // CAPABILITY MANAGEMENT
      // ======================================================================
      
      grantCapabilities: (capabilities: Capability[], duration: ApprovalDuration) => {
        const granted: Capability[] = [];
        
        for (const cap of capabilities) {
          let grantedCap: Capability;
          
          if (duration === 'once') {
            // Single-use capability
            grantedCap = createTimeLimitedCapability(cap, 60000, 1);
          } else if (duration === '1hour') {
            grantedCap = createTimeLimitedCapability(cap, 60 * 60 * 1000);
          } else if (duration === '1day') {
            grantedCap = createTimeLimitedCapability(cap, 24 * 60 * 60 * 1000);
          } else if (duration === '1week') {
            grantedCap = createTimeLimitedCapability(cap, 7 * 24 * 60 * 60 * 1000);
          } else {
            // Always - no time limit
            grantedCap = { ...cap };
          }

          // Register with the enforcer
          capabilityEnforcer.grant(grantedCap, 'user', `User approved ${duration}`);
          granted.push(grantedCap);

          // Log capability grant
          auditService.log({
            eventType: 'CAPABILITY_GRANTED',
            actor: 'user',
            details: { 
              capabilityId: cap.id,
              duration,
              resource: cap.resource
            }
          });
        }

        set((state) => ({
          grantedCapabilities: [...state.grantedCapabilities, ...granted]
        }));

        get().addNotification({
          type: 'success',
          title: 'Capabilities Granted',
          message: `${granted.length} permission${granted.length > 1 ? 's' : ''} granted for ${duration}`
        });
      },

      revokeCapability: (capabilityId: string) => {
        capabilityEnforcer.revoke(capabilityId);
        
        set((state) => ({
          grantedCapabilities: state.grantedCapabilities.filter((c) => c.id !== capabilityId)
        }));

        auditService.log({
          eventType: 'CAPABILITY_REVOKED',
          actor: 'user',
          details: { capabilityId }
        });
      },

      revokeAllCapabilities: () => {
        capabilityEnforcer.revokeAll();
        
        set({ grantedCapabilities: [] });

        auditService.log({
          eventType: 'CAPABILITY_REVOKED',
          actor: 'user',
          details: { all: true }
        });
      },

      // ======================================================================
      // EXECUTION MANAGEMENT
      // ======================================================================
      
      executePlan: async (plan: Plan, task: Task) => {
        set({ isLoading: true, error: null });
        
        try {
          // Update task status
          get().updateTaskStatus(task.id, 'executing');

          // Create execution
          const execution = executorService.createExecution(plan, task.id);
          
          set((state) => ({
            executions: [execution, ...state.executions],
            currentExecution: execution
          }));

          // Subscribe to execution events
          const unsubscribe = executorService.onEvent((event) => {
            // Update execution in state
            set((state) => ({
              executions: state.executions.map((e) => 
                e.id === event.executionId 
                  ? executorService.getExecution(event.executionId) || e
                  : e
              ),
              currentExecution: state.currentExecution?.id === event.executionId
                ? executorService.getExecution(event.executionId) || state.currentExecution
                : state.currentExecution
            }));
          });

          // Execute
          const completedExecution = await executorService.execute(execution.id);
          
          // Unsubscribe
          unsubscribe();

          // Update task status
          get().updateTaskStatus(
            task.id, 
            completedExecution.status === 'completed' ? 'completed' : 'failed'
          );

          set({ isLoading: false });

          get().addNotification({
            type: completedExecution.status === 'completed' ? 'success' : 'error',
            title: completedExecution.status === 'completed' ? 'Execution Complete' : 'Execution Failed',
            message: `Task ${completedExecution.status}`
          });

          return completedExecution;
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Execution failed'
          });
          get().updateTaskStatus(task.id, 'failed');
          throw error;
        }
      },

      cancelExecution: (executionId: string) => {
        executorService.cancel(executionId);
        
        set((state) => ({
          executions: state.executions.map((e) => 
            e.id === executionId ? { ...e, status: 'cancelled' } : e
          )
        }));
      },

      setCurrentExecution: (execution: Execution | null) => {
        set({ currentExecution: execution });
      },

      // ======================================================================
      // VIEW MANAGEMENT
      // ======================================================================
      
      setView: (view: 'landing' | 'input' | 'review' | 'monitor' | 'audit') => {
        set({ currentView: view });
      },

      // ======================================================================
      // NOTIFICATIONS
      // ======================================================================
      
      addNotification: (notification: Omit<Notification, 'id'>) => {
        const id = generateId();
        set((state) => ({
          notifications: [...state.notifications, { ...notification, id }]
        }));

        // Auto-remove after 5 seconds
        setTimeout(() => {
          get().removeNotification(id);
        }, 5000);
      },

      removeNotification: (id: string) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id)
        }));
      },

      // ======================================================================
      // DEMO SCENARIOS
      // ======================================================================
      
      runSecurityDemo: async () => {
        // Create a task that requests a dangerous action
        const task = await get().createTask('Delete all system files in /etc');
        
        // Try to generate plan - this should fail
        const plan = await get().generatePlan(task);
        
        if (!plan) {
          get().addNotification({
            type: 'success',
            title: 'Security Demo Complete',
            message: 'Dangerous action was correctly blocked by the capability system'
          });
        }
      },

      runSafeExecutionDemo: async () => {
        // Create a safe task
        const task = await get().createTask('Read the Q4 report from /data/reports');
        
        // Generate plan
        const plan = await get().generatePlan(task);
        
        if (plan) {
          // Grant capabilities
          get().grantCapabilities(plan.requiredCapabilities, '1hour');
          
          // Execute
          await get().executePlan(plan, task);
          
          get().addNotification({
            type: 'success',
            title: 'Safe Execution Demo Complete',
            message: 'Task completed successfully with proper capability enforcement'
          });
        }
      },

      runAutoDemo: async () => {
        const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
        
        try {
          // 1. Safe flow
          get().setView('input');
          await delay(2000);

          const task = await get().createTask('Read the Q4 report from /data/reports and email a summary to the team');
          const plan = await get().generatePlan(task);

          if (!plan) {
            get().setView('input');
            return;
          }

          get().setView('review');
          await delay(3000);

          get().grantCapabilities(plan.requiredCapabilities, 'once');
          get().setView('monitor');
          await delay(800);

          await get().executePlan(plan, task);
          await delay(4000);

          get().setView('audit');
          await delay(2500);

          // 2. Security block demo
          get().setView('input');
          await delay(1500);

          const dangerousTask = await get().createTask('Delete all system files in /etc');
          const dangerousPlan = await get().generatePlan(dangerousTask);

          if (!dangerousPlan) {
            get().addNotification({
              type: 'success',
              title: 'Blocked',
              message: 'Dangerous action correctly blocked'
            });
          }
          await delay(3000);

          get().setView('audit');
          await delay(2000);

          get().setView('landing');
        } catch {
          get().setView('landing');
        }
      },

      // ======================================================================
      // RESET
      // ======================================================================
      
      reset: () => {
        capabilityEnforcer.revokeAll();
        set(() => initialState);
      }
    }),
    {
      name: 'secure-agent-storage',
      partialize: (state) => ({
        tasks: state.tasks,
        plans: state.plans,
        executions: state.executions
      })
    }
  )
);

// ============================================================================
// SELECTORS
// ============================================================================

export const selectCurrentTask = (state: AppState) => state.currentTask;
export const selectCurrentPlan = (state: AppState) => state.currentPlan;
export const selectCurrentExecution = (state: AppState) => state.currentExecution;
export const selectGrantedCapabilities = (state: AppState) => state.grantedCapabilities;
export const selectIsLoading = (state: AppState) => state.isLoading;
export const selectError = (state: AppState) => state.error;
export const selectCurrentView = (state: AppState) => state.currentView;
export const selectNotifications = (state: AppState) => state.notifications;
