const os = require("os");

// Devuelve información "estática" (no cambia en tiempo real) del CPU.
function getCpuStaticInfo() {
  const cpus = os.cpus();
  const model = cpus[0]?.model ?? "Unknown";
  return { model, totalCores: cpus.length };
}

// Toma una "foto" del estado del CPU por núcleo.
// os.cpus() expone contadores acumulados desde que arrancó el sistema (en ms de CPU),
// por eso para obtener porcentaje de uso necesitamos comparar dos snapshots (delta).
function takeCpuSnapshot() {
  const cpus = os.cpus();
  return cpus.map((cpu) => {
    const times = cpu.times;
    const total =
      times.user + times.nice + times.sys + times.idle + times.irq;

    return {
      idle: times.idle,
      total,
    };
  });
}

// Calcula porcentaje de uso por núcleo usando dos snapshots consecutivos.
// usage = 1 - (idleDelta / totalDelta)
function calculateCoreUsagesPercent(previousSnapshot, currentSnapshot) {
  const result = [];

  const length = Math.min(previousSnapshot.length, currentSnapshot.length);
  for (let i = 0; i < length; i += 1) {
    const prev = previousSnapshot[i];
    const curr = currentSnapshot[i];

    const totalDelta = curr.total - prev.total;
    const idleDelta = curr.idle - prev.idle;

    const usage =
      totalDelta > 0 ? (1 - idleDelta / totalDelta) * 100 : 0;

    result.push(Math.max(0, Math.min(100, usage)));
  }

  return result;
}

module.exports = {
  calculateCoreUsagesPercent,
  getCpuStaticInfo,
  takeCpuSnapshot,
};
