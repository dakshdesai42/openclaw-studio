import { Queue } from "bullmq";
import { provisionAgentLifecycle, stopAgentLifecycle } from "./runtime.js";

type QueueMode = "bullmq" | "inline";

const redisUrl = process.env.REDIS_URL;
const queueName = "openclaw-agent-jobs";

const queue = redisUrl
  ? new Queue(queueName, {
      connection: {
        url: redisUrl
      }
    })
  : null;

export function getQueueMode(): QueueMode {
  return queue ? "bullmq" : "inline";
}

export function getQueueName() {
  return queueName;
}

export async function enqueueProvisionAgent(agentId: string) {
  if (queue) {
    await queue.add("provisionAgent", { agentId }, { removeOnComplete: true, removeOnFail: false });
    return;
  }

  // Inline fallback keeps async behavior for local demos without Redis.
  setTimeout(() => {
    void provisionAgentLifecycle(agentId);
  }, 10);
}

export async function enqueueStopAgent(agentId: string) {
  if (queue) {
    await queue.add("stopAgent", { agentId }, { removeOnComplete: true, removeOnFail: false });
    return;
  }

  setTimeout(() => {
    void stopAgentLifecycle(agentId);
  }, 10);
}
