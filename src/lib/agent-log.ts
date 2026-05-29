type AgentLogEntry = {
  agent: string;
  action: string;
  ok: boolean;
  detail?: string;
  at: string;
};

const MAX_BUFFER = 50;
const buffer: AgentLogEntry[] = [];

export function logAgent(
  agent: string,
  action: string,
  ok: boolean,
  detail?: string,
): void {
  const entry: AgentLogEntry = {
    agent,
    action,
    ok,
    detail: detail?.slice(0, 500),
    at: new Date().toISOString(),
  };
  buffer.unshift(entry);
  if (buffer.length > MAX_BUFFER) buffer.pop();

  const prefix = ok ? '[agent:ok]' : '[agent:err]';
  const msg = `${prefix} ${agent}.${action}${detail ? ` — ${detail}` : ''}`;
  if (ok) {
    console.info(msg);
  } else {
    console.warn(msg);
  }
}

export function getRecentAgentLogs(): AgentLogEntry[] {
  return [...buffer];
}
