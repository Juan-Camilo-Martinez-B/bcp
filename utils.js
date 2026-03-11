// Utilidades pequeñas para formatear salida en consola (CLI).
function clearConsole() {
  process.stdout.write("\x1b[2J\x1b[0f");
}

function formatPercent(value) {
  if (Number.isNaN(value) || value === null || value === undefined) return "N/A";
  return `${value.toFixed(0)}%`;
}

function padRight(value, width) {
  const text = String(value);
  if (text.length >= width) return text;
  return text + " ".repeat(width - text.length);
}

function formatTable(headers, rows) {
  const widths = headers.map((h) => String(h).length);

  for (const row of rows) {
    row.forEach((cell, i) => {
      widths[i] = Math.max(widths[i], String(cell).length);
    });
  }

  const headerLine = headers
    .map((h, i) => padRight(h, widths[i]))
    .join("  ");

  const separatorLine = widths.map((w) => "-".repeat(w)).join("  ");

  const bodyLines = rows.map((row) =>
    row.map((cell, i) => padRight(cell, widths[i])).join("  ")
  );

  return [headerLine, separatorLine, ...bodyLines].join("\n");
}

module.exports = {
  clearConsole,
  formatPercent,
  formatTable,
};
