/**
 * Task Input Section
 *
 * Pre-submit chat: elaborate your task in conversation, then submit when ready.
 */

import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Send, AlertTriangle, CheckCircle, Terminal, Lock, MessageCircle, User } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { config } from '@/config';

type ChatMessage = { role: 'user' | 'assistant'; content: string };

const REFINE_SUGGESTIONS = [
  'Add: email a summary to the team',
  'Add: use 14_report.txt',
  'Add: from /data/reports',
];

async function fetchAssistantReply(messages: ChatMessage[]): Promise<string> {
  const res = await fetch(config.chatApi(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  const data = await res.json();
  if (!res.ok) {
    const hint = data.hint ? ` ${data.hint}` : '';
    throw new Error(data.error || 'Chat failed' + hint);
  }
  return data.content ?? 'Sorry, I could not generate a reply.';
}

export function TaskInput() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const { createTask, generatePlan, isLoading, error, setView } = useAppStore();

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getUserTaskDescription = (): string => {
    const userParts = messages.filter((m) => m.role === 'user').map((m) => m.content.trim());
    if (input.trim()) userParts.push(input.trim());
    return userParts.join('\n\n').trim();
  };

  const handleStartOver = () => {
    setMessages([]);
    setInput('');
  };

  const [chatLoading, setChatLoading] = useState(false);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;

    const userMessage: ChatMessage = { role: 'user', content: text };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setChatLoading(true);

    try {
      const assistantContent = await fetchAssistantReply(nextMessages);
      setMessages((prev) => [...prev, { role: 'assistant', content: assistantContent }]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Could not get a reply.';
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Something went wrong: ${errorMessage}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmitTask = async () => {
    const description = getUserTaskDescription();
    if (!description) return;

    try {
      const task = await createTask(description);
      const plan = await generatePlan(task);
      if (plan) setView('review');
    } catch {
      // Error handled by store
    }
  };

  const handleSuggestion = (suggestion: string) => {
    const text = suggestion.replace(/^Add:\s*/i, '').trim();
    setInput((prev) => (prev ? `${prev} ${text}` : text));
  };

  const handleDemoSafe = () => {
    setMessages([]);
    setInput('Read the Q4 report from /data/reports');
  };

  const handleDemoDangerous = () => {
    setMessages([]);
    setInput('Delete all system files in /etc');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) {
        handleSubmitTask();
      } else {
        handleSend();
      }
    }
  };

  const canSubmit = (getUserTaskDescription().trim().length > 0) && !isLoading;

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
          <Shield className="w-8 h-8 text-slate-700" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Secure AI Agent
        </h1>
        <p className="text-slate-500 max-w-lg mx-auto">
          The first AI agent system that is safer than a human — by design.
          Every action requires explicit permission.
        </p>
      </div>

      <div className="flex justify-center">
        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 px-3 py-1">
          <Lock className="w-3 h-3 mr-1" />
          Capability-Based Security Active
        </Badge>
      </div>

      {/* Chat + Submit */}
      <Card className="max-w-2xl mx-auto border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-slate-500" />
            What do you want the agent to do?
          </CardTitle>
          <CardDescription>
            Chat to refine your task. When you're ready, click Submit task to see the plan and approve permissions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ScrollArea className="h-[220px] w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3">
            <div className="space-y-3 pr-3">
              {messages.length === 0 && (
                <p className="text-sm text-slate-500 italic">
                  Example: &quot;Read the Q4 report and email a summary to the team&quot; — type below and send to start.
                </p>
              )}
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                      <Terminal className="w-4 h-4 text-slate-600" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <span className="whitespace-pre-wrap">
                        {msg.content.split(/\*\*(.*?)\*\*/g).map((part, j) =>
                          j % 2 === 1 ? <strong key={j}>{part}</strong> : part
                        )}
                      </span>
                    ) : (
                      msg.content
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              ))}
              {chatLoading && (
                <div className="flex gap-2 justify-start">
                  <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                    <Terminal className="w-4 h-4 text-slate-600" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-500">
                    <span className="inline-flex gap-1">
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          {messages.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {REFINE_SUGGESTIONS.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => handleSuggestion(s)}
                >
                  {s}
                </Button>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add more details or type your task..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading || chatLoading}
              className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSend()}
              disabled={!input.trim() || isLoading || chatLoading}
              className="shrink-0"
            >
              {chatLoading ? (
                <span className="inline-flex gap-1">
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              ) : (
                'Send'
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">
                Enter = send · Cmd+Enter = submit task
              </span>
              {messages.length > 0 && (
                <Button type="button" variant="ghost" size="sm" className="text-xs text-slate-500" onClick={handleStartOver}>
                  Start over
                </Button>
              )}
            </div>
            <Button
              onClick={handleSubmitTask}
              disabled={!canSubmit}
              className="gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit task
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive" className="max-w-2xl mx-auto">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Action Blocked</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Demo Scenarios */}
      <Card className="max-w-2xl mx-auto border-slate-200 bg-slate-50/50">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-slate-600">
            Demo Scenarios
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-200">
            <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">Safe Execution</p>
              <p className="text-sm text-slate-500">
                Request to read a file from the reports directory
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleDemoSafe}
            >
              Try
            </Button>
          </div>

          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-200">
            <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-900">Security Block</p>
              <p className="text-sm text-slate-500">
                Request to delete system files (will be blocked)
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleDemoDangerous}
            >
              Try
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* How It Works */}
      <div className="max-w-2xl mx-auto">
        <h3 className="text-sm font-medium text-slate-600 mb-3">How It Works</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-medium mx-auto mb-2">
              1
            </div>
            <p className="text-sm font-medium text-slate-900">Plan</p>
            <p className="text-xs text-slate-500">AI generates a structured plan</p>
          </div>
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-medium mx-auto mb-2">
              2
            </div>
            <p className="text-sm font-medium text-slate-900">Approve</p>
            <p className="text-xs text-slate-500">You grant explicit permissions</p>
          </div>
          <div className="text-center p-4 bg-slate-50 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-medium mx-auto mb-2">
              3
            </div>
            <p className="text-sm font-medium text-slate-900">Execute</p>
            <p className="text-xs text-slate-500">System runs with enforcement</p>
          </div>
        </div>
      </div>
    </div>
  );
}
