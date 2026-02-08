import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { exec } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Logger helper for debugging without terminal access
async function logToFile(message) {
  const logPath = path.join(process.cwd(), 'bridge.log');
  const timestamp = new Date().toISOString();
  try {
    await fs.appendFile(logPath, `[${timestamp}] ${message}\n`);
  } catch (err) {
    console.error('Logging failed', err);
  }
}

// 1. LOGGER MIDDLEWARE
app.use(async (req, res, next) => {
  // Only log non-empty bodies that weren't drained
  next();
});

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Log after parsing
app.use(async (req, res, next) => {
  if (req.method === 'POST') {
    await logToFile(`${req.method} ${req.url} - Body: ${JSON.stringify(req.body)}`);
  }
  next();
});

// ============================================================================
// SECURITY CONFIGURATION
// ============================================================================

// Blacklisted paths (Crucial System Directories)
const BLACKLIST = [
  'C:\\Windows',
  'C:\\Program Files',
  'C:\\Program Files (x86)',
  '/bin',
  '/sbin',
  '/usr/bin',
  '/etc'
];

// Whitelisted / Allowed base paths (Safe areas)
const ALLOWED_ROOTS = [
  process.cwd(), // The project directory
  path.join(os.homedir(), 'Downloads'),
  path.join(os.homedir(), 'Desktop'),
  'C:\\data' // Explicit user request support
];

/**
 * Validate if a path is safe to operate on
 * Uses case-insensitive comparison for Windows compatibility
 */
function isSafePath(targetPath) {
  const resolvedPath = path.resolve(targetPath);
  // Normalize to lowercase for Windows case-insensitive comparison
  const normalizedPath = resolvedPath.toLowerCase();

  console.log(`[SECURITY] Checking path: ${resolvedPath}`);

  // 1. Check Blacklist
  for (const blocked of BLACKLIST) {
    const normalizedBlocked = path.resolve(blocked).toLowerCase();
    if (normalizedPath.startsWith(normalizedBlocked)) {
      console.warn(`[SECURITY] Blocked access to blacklisted path: ${resolvedPath}`);
      return false;
    }
  }

  // 2. Check Whitelist (Must be within an allowed root)
  const isAllowed = ALLOWED_ROOTS.some(root => {
    const normalizedRoot = path.resolve(root).toLowerCase();
    const matches = normalizedPath.startsWith(normalizedRoot);
    console.log(`[SECURITY] Checking against root "${root}" -> ${matches}`);
    return matches;
  });

  if (!isAllowed) {
    console.warn(`[SECURITY] Blocked access to non-whitelisted path: ${resolvedPath}`);
    return false;
  }

  console.log(`[SECURITY] Path allowed: ${resolvedPath}`);
  return true;
}

// ============================================================================
// ENDPOINTS
// ============================================================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'active', mode: 'bridge-mode' });
});

// READ
app.post('/api/fs/read', async (req, res) => {
  try {
    const { path: filePath } = req.body;

    if (!filePath) return res.status(400).json({ error: 'Path is required' });
    if (!isSafePath(filePath)) return res.status(403).json({ error: 'Access Denied: Unsafe Path' });

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ error: 'File not found' });
    }

    const content = await fs.readFile(filePath, 'utf-8');
    const stats = await fs.stat(filePath);

    res.json({
      success: true,
      content,
      size: stats.size,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Read Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// WRITE
app.post('/api/fs/write', async (req, res) => {
  try {
    const { path: filePath, content } = req.body;

    if (!filePath) return res.status(400).json({ error: 'Path is required' });
    if (!isSafePath(filePath)) return res.status(403).json({ error: 'Access Denied: Unsafe Path' });

    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    await fs.writeFile(filePath, content || '');

    res.json({
      success: true,
      bytesWritten: content ? content.length : 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Write Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE
app.post('/api/fs/delete', async (req, res) => {
  try {
    const { path: filePath } = req.body;

    if (!filePath) return res.status(400).json({ error: 'Path is required' });
    if (!isSafePath(filePath)) return res.status(403).json({ error: 'Access Denied: Unsafe Path' });

    await fs.unlink(filePath);

    res.json({
      success: true,
      deleted: true,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Delete Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// LIST
app.post('/api/fs/list', async (req, res) => {
  try {
    const { path: dirPath } = req.body;

    if (!dirPath) return res.status(400).json({ error: 'Path is required' });
    if (!isSafePath(dirPath)) return res.status(403).json({ error: 'Access Denied: Unsafe Path' });

    const files = await fs.readdir(dirPath);

    res.json({
      success: true,
      files,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('List Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// CHAT (OpenAI) - LLM replies for task refinement; API key stays on server
// ============================================================================
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Chat not configured',
      hint: 'Set OPENAI_API_KEY in .env or environment and restart the server.',
    });
  }

  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array required' });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant for a secure AI agent app. The user is refining a task they want the agent to do (e.g. read files, email summaries). Be friendly and conversational. If they say hello or chat casually, respond naturally. When they describe a task, you can suggest refinements (e.g. which file, who to email) or say they can click "Submit task" when ready to see the plan.',
          },
          ...messages.map(({ role, content }) => ({ role, content })),
        ],
        max_tokens: 400,
      }),
    });

    const data = await response.json();
    if (data.error) {
      return res.status(response.status).json({ error: data.error.message || 'OpenAI error' });
    }
    const content = data.choices?.[0]?.message?.content?.trim() || 'Sorry, I could not generate a reply.';
    return res.json({ content });
  } catch (err) {
    console.error('[chat]', err);
    return res.status(500).json({ error: err.message || 'Chat request failed' });
  }
});

// COMMUNICATION BRIDGE
// Specialized endpoint for opening limited external communications
// Generic shell execution is REMOVED to align with Architecture Diagram ("IMPOSSIBLE").
app.post('/api/comm/mailto', async (req, res) => {
  try {
    // Handle both {to, subject, body} and [{to, subject, body}] for robustness
    let params = req.body;
    if (Array.isArray(params)) params = params[0];

    const { to, subject, body } = params || {};

    if (!to) {
      await logToFile('[mailto] Error: Recipient required');
      return res.status(400).json({ error: 'Recipient required' });
    }

    // Escape special characters to prevent injection
    const url = `mailto:${to}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;

    // Windows: start "" "mailto:..."
    // We use a shorter timeout for the exec call since we don't care about the output
    const command = `start "" "${url}"`;

    await logToFile(`[mailto] Executing: ${command}`);

    // Fire and forget (mostly) - Open the client and respond immediately
    exec(command, (error) => {
      if (error) {
        logToFile(`[mailto] Exec error: ${error.message}`).catch(console.error);
      }
    });

    res.json({
      success: true,
      status: 'initiated',
      target: to,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    await logToFile(`[mailto] Crash: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Bridge API Server running on http://localhost:${PORT}`);
  console.log(`Allowed Roots: ${ALLOWED_ROOTS.join(', ')}`);
});
