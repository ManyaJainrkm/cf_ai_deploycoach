import { describe, expect, it } from "vitest";
import { analyzeLog, LOG_PATTERNS } from "./log-patterns";

const samples: Record<string, string> = {
  CrashLoopBackOff: "api-7d9f   0/1   CrashLoopBackOff   5 (32s ago)   4m",
  OOMKilled: "Last State: Terminated  Reason: OOMKilled  Exit Code: 137",
  ImagePullBackOff:
    'Failed to pull image "registry.local/api:v2": ErrImagePull',
  PermissionError: "open /var/run/app.sock: permission denied",
  ConnectionRefused: "dial tcp 10.0.0.12:5432: connect: connection refused",
  MissingSecretOrConfigMap: 'Error: secret "db-credentials" not found',
  JenkinsBuildFailure: "[INFO] BUILD FAILURE"
};

describe("analyzeLog", () => {
  it.each(Object.entries(samples))("detects %s", (type, log) => {
    const result = analyzeLog(log);
    expect(result.detected).toBe(true);
    if (result.detected)
      expect(result.errors.map((e) => e.type)).toEqual([type]);
  });

  it("has a sample for every known pattern", () => {
    expect(Object.keys(samples).sort()).toEqual(
      LOG_PATTERNS.map((p) => p.type).sort()
    );
  });

  it("is case-insensitive", () => {
    expect(analyzeLog("pod status: crashloopbackoff").detected).toBe(true);
  });

  it("reports every pattern found in one log, in pattern order", () => {
    const result = analyzeLog(
      `${samples.OOMKilled}\n${samples.CrashLoopBackOff}`
    );
    expect(result.detected && result.errors.map((e) => e.type)).toEqual([
      "CrashLoopBackOff",
      "OOMKilled"
    ]);
  });

  it("returns a hint with every match", () => {
    const result = analyzeLog(Object.values(samples).join("\n"));
    expect(
      result.detected && result.errors.every((e) => e.hint.length > 0)
    ).toBe(true);
  });

  it("says nothing was detected for a clean log", () => {
    expect(analyzeLog("Started server on :8080\nReady.")).toEqual({
      detected: false,
      message:
        "No known error pattern detected. Sharing the full log will help diagnose further."
    });
  });
});
