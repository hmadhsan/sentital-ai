import { describe, it, expect } from 'vitest';
import { capabilityRegistry, capabilityEnforcer, createTimeLimitedCapability } from './capabilitySystem';
import type { Action } from '@/types';

describe('CapabilitySystem', () => {
  describe('capabilityRegistry', () => {
    it('has fs.read capability', () => {
      const cap = capabilityRegistry.get('cap-fs-read-reports');
      expect(cap).toBeDefined();
      expect(cap?.type).toBe('fs.read');
      expect(cap?.actions).toContain('fs.read');
    });

    it('returns undefined for unknown capability', () => {
      expect(capabilityRegistry.get('cap-unknown')).toBeUndefined();
    });
  });

  describe('capabilityEnforcer', () => {
    const readAction: Action = {
      id: 'act-1',
      type: 'fs.read',
      resource: 'C:\\data\\reports\\14_report.txt',
      parameters: { path: 'C:\\data\\reports\\14_report.txt' },
    };

    beforeEach(() => {
      capabilityEnforcer.revokeAll();
    });

    it('denies when capability not granted', () => {
      const result = capabilityEnforcer.check(readAction, 'cap-fs-read-reports');
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('not granted');
    });

    it('allows when capability is granted and resource matches', () => {
      const cap = capabilityRegistry.get('cap-fs-read-reports');
      expect(cap).toBeDefined();
      if (cap) {
        capabilityEnforcer.grant(cap, 'user', 'test');
        const result = capabilityEnforcer.check(readAction, 'cap-fs-read-reports');
        expect(result.allowed).toBe(true);
      }
    });
  });

  describe('createTimeLimitedCapability', () => {
    it('adds timeLimit to capability', () => {
      const cap = capabilityRegistry.get('cap-fs-read-reports');
      expect(cap).toBeDefined();
      if (cap) {
        const limited = createTimeLimitedCapability(cap, 60_000);
        expect(limited.constraints.timeLimit).toBeDefined();
        expect(limited.constraints.timeLimit?.expiresAt.getTime()).toBeGreaterThan(Date.now());
      }
    });
  });
});
