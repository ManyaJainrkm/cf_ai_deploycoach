/**
 * Known error patterns in Kubernetes, Docker and Jenkins logs, with a fix hint for each.
 * Used by the analyzeLog tool in server.ts. Kept as a plain function so it can be tested.
 */
export interface LogPattern {
  pattern: RegExp;
  type: string;
  hint: string;
}

export const LOG_PATTERNS: readonly LogPattern[] = [
  {
    pattern: /CrashLoopBackOff/i,
    type: "CrashLoopBackOff",
    hint: "Container is crashing repeatedly. Check logs with: kubectl logs <pod> --previous"
  },
  {
    pattern: /OOMKilled/i,
    type: "OOMKilled",
    hint: "Container exceeded memory limit. Increase memory in your deployment spec."
  },
  {
    pattern: /ImagePullBackOff|ErrImagePull/i,
    type: "ImagePullBackOff",
    hint: "Cannot pull container image. Check image name, tag, and registry credentials."
  },
  {
    pattern: /permission denied/i,
    type: "PermissionError",
    hint: "File or socket permission issue. Check securityContext and volume ownership."
  },
  {
    pattern: /connection refused/i,
    type: "ConnectionRefused",
    hint: "Service not reachable. Check if the target pod is running and the port is correct."
  },
  {
    pattern: /secret.*not found|configmap.*not found/i,
    type: "MissingSecretOrConfigMap",
    hint: "Referenced secret or configmap does not exist in the namespace."
  },
  {
    pattern: /Build.*FAILURE|BUILD FAILURE/i,
    type: "JenkinsBuildFailure",
    hint: "Jenkins build failed. Check the build logs above this line for the root cause."
  }
];

export type LogAnalysis =
  | { detected: false; message: string }
  | { detected: true; errors: { type: string; hint: string }[] };

export function analyzeLog(log: string): LogAnalysis {
  const matches = LOG_PATTERNS.filter((p) => p.pattern.test(log));

  if (matches.length === 0) {
    return {
      detected: false,
      message:
        "No known error pattern detected. Sharing the full log will help diagnose further."
    };
  }

  return {
    detected: true,
    errors: matches.map((m) => ({ type: m.type, hint: m.hint }))
  };
}
