const cluster = require("cluster");
const os = require("os");
const config = require("./config/config");

cluster.schedulingPolicy = cluster.SCHED_RR;

const totalCpus =
  typeof os.availableParallelism === "function"
    ? os.availableParallelism()
    : os.cpus().length;

const isProduction = config.NODE_ENV === "production";

// Configure workers
const workers = isProduction
  ? totalCpus
  : Math.max(1, Math.min(4, totalCpus - 2));

const SHUTDOWN_TIMEOUT = 10000;

if (cluster.isPrimary) {
  let stopping = false;

  const workerIndexes = new Map();

  console.log("----------------------------------");
  console.log("       OMNIMALL CLUSTER");
  console.log("----------------------------------");
  console.log(`Primary PID: ${process.pid}`);
  console.log(`Environment: ${config.NODE_ENV || "development"}`);
  console.log(`Available CPUs: ${totalCpus}`);
  console.log(`Workers: ${workers}`);
  console.log("----------------------------------");

  // Start worker
  const spawnWorker = (index) => {
    if (stopping) return;

    const worker = cluster.fork({
      WORKER_INDEX: String(index),
    });

    workerIndexes.set(worker.id, index);

    console.log(
      `[WORKER STARTED] PID: ${worker.process.pid} | Index: ${index}`,
    );
  };

  // Initialize workers
  for (let i = 0; i < workers; i++) {
    spawnWorker(i);
  }

  // Worker crash recovery
  cluster.on("exit", (worker, code, signal) => {
    const index = workerIndexes.get(worker.id);

    workerIndexes.delete(worker.id);

    console.error(
      `[WORKER EXITED] PID: ${worker.process.pid} | Code: ${code} | Signal: ${signal}`,
    );

    if (stopping) {
      if (Object.keys(cluster.workers).length === 0) {
        console.log("[CLUSTER] All workers stopped.");
        process.exit(0);
      }

      return;
    }

    console.log(`[CLUSTER] Restarting worker index ${index}`);

    spawnWorker(index);
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    if (stopping) return;

    stopping = true;

    console.log(`[CLUSTER] Received ${signal}. Shutting down...`);

    for (const id in cluster.workers) {
      const worker = cluster.workers[id];

      if (worker) {
        worker.process.kill("SIGTERM");
      }
    }

    const forceExit = setTimeout(() => {
      console.error("[CLUSTER] Shutdown timeout. Forcing exit.");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT);

    forceExit.unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
} else {
  console.log(
    `[WORKER READY] PID: ${process.pid} | Index: ${process.env.WORKER_INDEX}`,
  );

  require("./server");
}
