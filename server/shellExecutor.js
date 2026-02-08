
import { exec } from 'child_process';
import path from 'path';
import os from 'os';

// ============================================================================
// SECURITY CONFIGURATION
// ============================================================================

// Commands that are generally strictly forbidden
const BLACKLISTED_COMMANDS = [
  'rm -rf /',
  'format ',
  'mkfs',
  ':(){:|:&};:', // Fork bomb
  'wget', // prevent downloading arbitrary code? maybe allow with warning
  'curl | sh',
  'nc -e',
  // Windows specific
  'format c:',
  'rd /s /q c:\\windows',
  'del /f /s /q c:\\windows'
];

// Commands that are explicitly allowed (base command only)
// This is a "Defense in Depth" measure. 
// The primary security layer is the Capability System on the frontend.
const ALLOWED_COMMANDS = [
  'dir', 'ls',
  'cd', 'pwd',
  'echo', 'print',
  'type', 'cat',
  'mkdir', 'md',
  'copy', 'cp',
  'move', 'mv',
  'git',
  'npm',
  'node',
  'python',
  'where', 'which',
  'ping',
  'ipconfig', 'ifconfig',
  'whoami',
  'date', 'time',
  'start' // Allow opening default applications (e.g. mailto:)
];

/**
 * Valiate if a command is safe to execute
 */
function isSafeCommand(command) {
  const trimmed = command.trim();

  // 1. Check Blacklist
  for (const blocked of BLACKLISTED_COMMANDS) {
    if (trimmed.toLowerCase().includes(blocked.toLowerCase())) {
      console.warn(`[SECURITY] Blocked blacklisted command: ${command}`);
      return false;
    }
  }

  // 2. Check Whitelist (Defense in Depth)
  // We check if the command starts with one of the allowed commands
  // This is a loose check because "git status" starts with "git"
  const baseCommand = trimmed.split(' ')[0].toLowerCase();

  // special case for windows drive letters e.g. "C:"
  if (/^[a-z]:$/.test(baseCommand)) return true;

  const isAllowed = ALLOWED_COMMANDS.some(allowed =>
    baseCommand === allowed || baseCommand === allowed + '.exe' || baseCommand === allowed + '.cmd'
  );

  if (!isAllowed) {
    console.warn(`[SECURITY] Blocked non-whitelisted command: ${baseCommand}`);
    return false;
  }

  return true;
}

export const executeShell = async (req, res) => {
  try {
    const { command, cwd } = req.body;

    if (!command) return res.status(400).json({ error: 'Command is required' });

    // Security Check
    if (!isSafeCommand(command)) {
      return res.status(403).json({ error: 'Access Denied: Unsafe Command' });
    }

    // Default CWD to project root if not specified, but validate it
    const workingDir = cwd ? path.resolve(cwd) : process.cwd();

    console.log(`[SHELL] Executing: "${command}" in "${workingDir}"`);

    exec(command, { cwd: workingDir, maxBuffer: 1024 * 1024 * 5 }, (error, stdout, stderr) => {
      res.json({
        success: !error,
        code: error ? error.code : 0,
        stdout: stdout ? stdout.toString() : '',
        stderr: stderr ? stderr.toString() : '',
        timestamp: new Date().toISOString()
      });
    });

  } catch (error) {
    console.error('Shell Execution Error:', error);
    res.status(500).json({ error: error.message });
  }
};
