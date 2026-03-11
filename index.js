const os = require("os");

// CLI principal: actualiza cada 2 segundos y muestra uso de CPU por núcleo + procesos.
const {
  calculateCoreUsagesPercent,
  getCpuStaticInfo,
  takeCpuSnapshot,
} = require("./cpu");
const { listProcesses } = require("./processes");
const { clearConsole, formatPercent, formatTable } = require("./utils");

const REFRESH_INTERVAL_MS = 2000;
const MAX_PROCESSES = 30;

const staticCpuInfo = getCpuStaticInfo();
let previousSnapshot = takeCpuSnapshot();
let isTickRunning = false;

function renderCpuInfo(coreUsagesPercent) {
  const lines = [];

  lines.push("CPU INFO");
  lines.push("--------");
  lines.push(`Platform: ${os.platform()}`);
  lines.push(`CPU model: ${staticCpuInfo.model}`);
  lines.push(`Total cores: ${staticCpuInfo.totalCores}`);
  lines.push("");

  for (let i = 0; i < coreUsagesPercent.length; i += 1) {
    lines.push(`Core ${i}: ${formatPercent(coreUsagesPercent[i])}`);
  }

  return lines.join("\n");
}

function renderProcessesTable(processes) {
  const headers = ["PID", "NAME", "CPU%"];
  const rows = processes.map((p) => [
    String(p.pid),
    p.name,
    p.cpu === null ? "N/A" : `${p.cpu.toFixed(1)}%`,
  ]);

  const lines = [];
  lines.push("");
  lines.push("ACTIVE PROCESSES");
  lines.push("----------------");
  lines.push(formatTable(headers, rows));

  return lines.join("\n");
}

async function tick() {
  if (isTickRunning) return;
  isTickRunning = true;

  try {
    // Para obtener porcentajes, siempre comparamos el snapshot actual vs. el anterior.
    const currentSnapshot = takeCpuSnapshot();
    const coreUsagesPercent = calculateCoreUsagesPercent(
      previousSnapshot,
      currentSnapshot
    );
    previousSnapshot = currentSnapshot;

    const processes = await listProcesses({ limit: MAX_PROCESSES });

    clearConsole();
    process.stdout.write(renderCpuInfo(coreUsagesPercent));
    process.stdout.write(renderProcessesTable(processes));
    process.stdout.write("\n");
    process.stdout.write(`\nUpdated: ${new Date().toLocaleTimeString()}\n`);
  } catch (error) {
    clearConsole();
    process.stdout.write("ERROR\n-----\n");
    process.stdout.write(`${error?.message ?? String(error)}\n`);
  } finally {
    isTickRunning = false;
  }
}

process.on("SIGINT", () => {
  process.stdout.write("\nSaliendo...\n");
  process.exit(0);
});

tick();
setInterval(tick, REFRESH_INTERVAL_MS);
