import { Worker } from "bullmq";
import { addAgentLog, initDb } from "./db.js";
import { getQueueName } from "./queue.js";
import { provisionAgentLifecycle, stopAgentLifecycle } from "./runtime.js";

async function startWorker() {
  await initDb();

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.error("REDIS_URL is required to run the BullMQ worker.");
    process.exit(1);
  }

  const worker = new Worker(
    getQueueName(),
    async (job) => {
      const { agentId } = job.data as { agentId: string };
      if (job.name === "provisionAgent") {
        await provisionAgentLifecycle(agentId);
        return;
      }

      if (job.name === "stopAgent") {
        await stopAgentLifecycle(agentId);
        return;
      }

      throw new Error(`Unsupported job ${job.name}`);
    },
    {
      connection: { url: redisUrl },
      concurrency: 5
    }
  );

  worker.on("failed", (job, error) => {
    const agentId = (job?.data as { agentId?: string } | undefined)?.agentId;
    if (agentId) {
      void addAgentLog(agentId, "queue_error", "Queue job failed", {
        jobName: job?.name,
        error: error.message
      });
    }
  });

  console.log(`Worker listening on queue '${getQueueName()}'`);
}

void startWorker();
