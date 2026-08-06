import { cpus, freemem, totalmem, platform, release, hostname } from "node:os";
import type { Vitals } from "../shared/types";

/**
 * Live machine readout for the system panel.
 *
 * os.cpus() reports cumulative tick counts since boot, so a single reading
 * says nothing about current load — the delta between two samples is the
 * actual utilisation.
 */

type Sample = { idle: number; total: number };

function sample(): Sample {
  let idle = 0;
  let total = 0;
  for (const cpu of cpus()) {
    for (const value of Object.values(cpu.times)) total += value;
    idle += cpu.times.idle;
  }
  return { idle, total };
}

let previous = sample();

export function readVitals(toolCalls: number): Vitals {
  const current = sample();
  const idleDelta = current.idle - previous.idle;
  const totalDelta = current.total - previous.total;
  previous = current;

  // A first call, or two calls in the same millisecond, gives no delta.
  const cpu = totalDelta > 0 ? Math.max(0, Math.min(100, 100 - (idleDelta / totalDelta) * 100)) : 0;

  const total = totalmem();
  const used = total - freemem();

  return {
    cpu: Math.round(cpu),
    memUsedGb: +(used / 1024 ** 3).toFixed(1),
    memTotalGb: +(total / 1024 ** 3).toFixed(1),
    memPercent: Math.round((used / total) * 100),
    cores: cpus().length,
    cpuModel: cpus()[0]?.model.replace(/\s+/g, " ").trim() ?? "unknown",
    platform: `${platform()} ${release()}`,
    host: hostname(),
    uptimeMs: Math.round(process.uptime() * 1000),
    toolCalls,
  };
}
