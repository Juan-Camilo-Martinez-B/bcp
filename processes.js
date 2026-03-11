const os = require("os");
const { exec } = require("child_process");
const { promisify } = require("util");

const execAsync = promisify(exec);

// tasklist en Windows devuelve CSV; este parser evita dependencias externas.
function parseTasklistCsvLine(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('"') || !trimmed.endsWith('"')) return null;

  const parts = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];

    if (ch === '"') {
      const next = trimmed[i + 1];
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (ch === "," && !inQuotes) {
      parts.push(current);
      current = "";
      continue;
    }

    current += ch;
  }

  parts.push(current);
  return parts;
}

// ps en Linux/macOS permite solicitar %CPU; lo interpretamos si viene presente.
function parsePsLines(output) {
  const lines = output.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const processes = [];

  for (const line of lines) {
    const withCpu = line.match(/^(\d+)\s+(.+?)\s+([\d.]+)$/);
    if (withCpu) {
      const pid = Number(withCpu[1]);
      const name = withCpu[2];
      const cpu = Number(withCpu[3]);
      processes.push({ pid, name, cpu: Number.isFinite(cpu) ? cpu : null });
      continue;
    }

    const withoutCpu = line.match(/^(\d+)\s+(.+)$/);
    if (withoutCpu) {
      const pid = Number(withoutCpu[1]);
      const name = withoutCpu[2];
      processes.push({ pid, name, cpu: null });
    }
  }

  return processes;
}

// Lista procesos activos de forma multiplataforma.
// - Windows: tasklist (no ofrece %CPU por proceso de forma estándar -> se muestra N/A)
// - Linux/macOS: ps con %cpu (si el sistema lo soporta)
async function listProcesses({ limit = 30 } = {}) {
  const platform = os.platform();

  if (platform === "win32") {
    const { stdout } = await execAsync("tasklist /FO CSV /NH", {
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024,
    });

    const lines = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const processes = [];

    for (const line of lines) {
      const fields = parseTasklistCsvLine(line);
      if (!fields || fields.length < 2) continue;

      const name = fields[0];
      const pid = Number(fields[1]);
      if (!Number.isFinite(pid)) continue;

      processes.push({ pid, name, cpu: null });
    }

    return processes.slice(0, limit);
  }

  try {
    const { stdout } = await execAsync("ps -Ao pid=,comm=,%cpu=", {
      maxBuffer: 10 * 1024 * 1024,
    });

    const processes = parsePsLines(stdout)
      .sort((a, b) => (b.cpu ?? -1) - (a.cpu ?? -1))
      .slice(0, limit);

    return processes;
  } catch {
    const { stdout } = await execAsync("ps -A -o pid=,comm=", {
      maxBuffer: 10 * 1024 * 1024,
    });

    return parsePsLines(stdout).slice(0, limit);
  }
}

module.exports = { listProcesses };
