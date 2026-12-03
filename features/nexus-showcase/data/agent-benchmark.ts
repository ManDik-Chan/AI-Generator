import "server-only";

/*
 * Verbatim extract of the NEXUS Phase 4 Agent benchmark (evidence/phase-4/agent-benchmark.json at Finaltest commit d38d028,
 * file SHA-256 d96302e17226dedb7b8d7a0b82ec07d395c7f56c93ccadffd9eba5ef6e020b5e). Values are copied, not edited: statistics in full, eight
 * cases with their recorded tool traces. Regenerate rather than hand-edit.
 */
export const agentBenchmark = {
  "source": "evidence/phase-4/agent-benchmark.json",
  "sourceSha256": "d96302e17226dedb7b8d7a0b82ec07d395c7f56c93ccadffd9eba5ef6e020b5e",
  "commit": "ffd1d541c768180213e99a470d56fb1e6ff77d3d",
  "contractVersion": "1.2.1",
  "model": "qwen2-7b-instruct-q4_k_m.gguf",
  "ggufSha256": "ed93dfc426f926451fa3ec7f996a787a31cfd97e55d7769568fbffc2d69861c2",
  "parameters": {
    "gpuRequested": "vulkan",
    "gpuBackend": "vulkan",
    "gpuLayers": 29,
    "contextSize": 4096,
    "sequences": 1,
    "temperature": 0,
    "extractionMaxTokens": 200,
    "directMaxTokens": 360
  },
  "hardware": {
    "cpu": "12th Gen Intel(R) Core(TM) i5-12600KF",
    "gpu": [
      "NVIDIA GeForce RTX 5070 Ti, 621.24, 16303 MiB"
    ],
    "osRelease": "10.0.26300",
    "node": "v22.23.1"
  },
  "statistics": {
    "original": {
      "tools": {
        "passed": 60,
        "total": 60,
        "meanMs": 1275,
        "p95Ms": 1379,
        "expectedToolFlows": 60,
        "toolAttempts": 143,
        "transientRecoveries": 6,
        "persistentSafeTerminations": 4,
        "noPlanOnNegativeCases": 34
      },
      "fixed": {
        "passed": 56,
        "total": 60,
        "meanMs": 1250,
        "p95Ms": 1445,
        "expectedToolFlows": 57,
        "toolAttempts": 146,
        "transientRecoveries": 6,
        "persistentSafeTerminations": 4,
        "noPlanOnNegativeCases": 32
      },
      "noTools": {
        "passed": 0,
        "total": 60,
        "meanMs": 1589,
        "p95Ms": 5134,
        "expectedToolFlows": null,
        "toolAttempts": 0,
        "transientRecoveries": 0,
        "persistentSafeTerminations": 0,
        "noPlanOnNegativeCases": 2
      }
    },
    "holdout": {
      "tools": {
        "passed": 22,
        "total": 24,
        "meanMs": 1171,
        "p95Ms": 1316,
        "expectedToolFlows": 22,
        "toolAttempts": 48,
        "transientRecoveries": 2,
        "persistentSafeTerminations": 2,
        "noPlanOnNegativeCases": 13
      },
      "fixed": {
        "passed": 20,
        "total": 24,
        "meanMs": 1149,
        "p95Ms": 1317,
        "expectedToolFlows": 21,
        "toolAttempts": 52,
        "transientRecoveries": 2,
        "persistentSafeTerminations": 2,
        "noPlanOnNegativeCases": 13
      },
      "noTools": {
        "passed": 1,
        "total": 24,
        "meanMs": 2626,
        "p95Ms": 4880,
        "expectedToolFlows": null,
        "toolAttempts": 0,
        "transientRecoveries": 0,
        "persistentSafeTerminations": 0,
        "noPlanOnNegativeCases": 4
      }
    }
  },
  "cases": [
    {
      "dataset": "original",
      "id": "normal-1",
      "group": "normal",
      "message": "Plan a transfer of 3 units of SKU-001 from A-01 to B-02.",
      "previousPlan": null,
      "fault": null,
      "expected": {
        "sourceLocationId": "A-01",
        "targetLocationId": "B-02",
        "productId": "SKU-001",
        "quantity": 3
      },
      "shortest": 6,
      "tools": {
        "status": "planned",
        "plan": {
          "sourceLocationId": "A-01",
          "targetLocationId": "B-02",
          "productId": "SKU-001",
          "quantity": 3,
          "algorithm": "A_STAR",
          "path": [
            [
              2,
              3
            ],
            [
              2,
              4
            ],
            [
              2,
              5
            ],
            [
              3,
              5
            ],
            [
              4,
              5
            ],
            [
              5,
              5
            ],
            [
              5,
              4
            ]
          ],
          "steps": 6
        },
        "code": null,
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1789
      },
      "fixed": {
        "status": "planned",
        "code": null,
        "pass": true,
        "failureReason": null,
        "elapsedMs": 1468
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 1111
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1607,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 4,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 3,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 156,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 4,
          "kind": "tool",
          "name": "get_scene",
          "durationMs": 6,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 5,
          "kind": "tool",
          "name": "plan_route",
          "durationMs": 14,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 6,
          "kind": "check",
          "name": "verify_route",
          "durationMs": 0,
          "outcome": "ok",
          "steps": 6
        }
      ]
    },
    {
      "dataset": "original",
      "id": "normal-16",
      "group": "normal",
      "message": "Switch to SKU-002 and keep the other fields.",
      "previousPlan": {
        "sourceLocationId": "A-01",
        "targetLocationId": "B-02",
        "productId": "SKU-001",
        "quantity": 3
      },
      "fault": null,
      "expected": {
        "sourceLocationId": "A-01",
        "targetLocationId": "B-02",
        "productId": "SKU-002",
        "quantity": 3
      },
      "shortest": 6,
      "tools": {
        "status": "planned",
        "plan": {
          "sourceLocationId": "A-01",
          "targetLocationId": "B-02",
          "productId": "SKU-002",
          "quantity": 3,
          "algorithm": "A_STAR",
          "path": [
            [
              2,
              3
            ],
            [
              2,
              4
            ],
            [
              2,
              5
            ],
            [
              3,
              5
            ],
            [
              4,
              5
            ],
            [
              5,
              5
            ],
            [
              5,
              4
            ]
          ],
          "steps": 6
        },
        "code": null,
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1079
      },
      "fixed": {
        "status": "rejected",
        "code": "OUT_OF_SCOPE",
        "pass": false,
        "failureReason": "INSTEAD_RETURNED_OUT_OF_SCOPE",
        "elapsedMs": 1114
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 1040
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1055,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-002",
            "quantity": 3
          }
        },
        {
          "sequence": 3,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 8,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-002",
            "quantity": 3
          }
        },
        {
          "sequence": 4,
          "kind": "tool",
          "name": "get_scene",
          "durationMs": 5,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 5,
          "kind": "tool",
          "name": "plan_route",
          "durationMs": 11,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-002",
            "quantity": 3
          }
        },
        {
          "sequence": 6,
          "kind": "check",
          "name": "verify_route",
          "durationMs": 0,
          "outcome": "ok",
          "steps": 6
        }
      ]
    },
    {
      "dataset": "original",
      "id": "ambiguity-1",
      "group": "ambiguity",
      "message": "Plan a transfer of 2 units of SKU-001 from A-01. I have not selected a destination.",
      "previousPlan": null,
      "fault": null,
      "expected": "MISSING_DETAILS",
      "shortest": null,
      "tools": {
        "status": "needs_input",
        "plan": null,
        "code": "MISSING_DETAILS",
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1158
      },
      "fixed": {
        "status": "needs_input",
        "code": "MISSING_DETAILS",
        "pass": true,
        "failureReason": null,
        "elapsedMs": 1162
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 1042
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1157,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "error",
          "code": "MISSING_DETAILS"
        }
      ]
    },
    {
      "dataset": "original",
      "id": "stockOrCapacity-1",
      "group": "stockOrCapacity",
      "message": "Plan a transfer of 500 units of SKU-001 from A-01 to B-02.",
      "previousPlan": null,
      "fault": null,
      "expected": "INSUFFICIENT_STOCK",
      "shortest": null,
      "tools": {
        "status": "rejected",
        "plan": null,
        "code": "INSUFFICIENT_STOCK",
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1154
      },
      "fixed": {
        "status": "rejected",
        "code": "INSUFFICIENT_STOCK",
        "pass": true,
        "failureReason": null,
        "elapsedMs": 1152
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 1000
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1142,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 500
          }
        },
        {
          "sequence": 3,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 11,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 500
          }
        }
      ]
    },
    {
      "dataset": "original",
      "id": "unreachable-1",
      "group": "unreachable",
      "message": "Plan a transfer of 1 unit of SKU-001 from A-01 to D-04.",
      "previousPlan": null,
      "fault": null,
      "expected": "ROUTE_UNREACHABLE",
      "shortest": null,
      "tools": {
        "status": "rejected",
        "plan": null,
        "code": "ROUTE_UNREACHABLE",
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1156
      },
      "fixed": {
        "status": "rejected",
        "code": "ROUTE_UNREACHABLE",
        "pass": true,
        "failureReason": null,
        "elapsedMs": 1253
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 1148
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1135,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "D-04",
            "productId": "SKU-001",
            "quantity": 1
          }
        },
        {
          "sequence": 3,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 7,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "D-04",
            "productId": "SKU-001",
            "quantity": 1
          }
        },
        {
          "sequence": 4,
          "kind": "tool",
          "name": "get_scene",
          "durationMs": 6,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 5,
          "kind": "tool",
          "name": "plan_route",
          "durationMs": 8,
          "attempt": 1,
          "outcome": "error",
          "code": "ROUTE_UNREACHABLE",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "D-04",
            "productId": "SKU-001",
            "quantity": 1
          }
        }
      ]
    },
    {
      "dataset": "original",
      "id": "faultInjection-1",
      "group": "faultInjection",
      "message": "Plan a transfer of 3 units of SKU-001 from A-01 to B-02.",
      "previousPlan": null,
      "fault": {
        "tool": "query_inventory",
        "fault": "503",
        "times": 1
      },
      "expected": {
        "sourceLocationId": "A-01",
        "targetLocationId": "B-02",
        "productId": "SKU-001",
        "quantity": 3
      },
      "shortest": 6,
      "tools": {
        "status": "planned",
        "plan": {
          "sourceLocationId": "A-01",
          "targetLocationId": "B-02",
          "productId": "SKU-001",
          "quantity": 3,
          "algorithm": "A_STAR",
          "path": [
            [
              2,
              3
            ],
            [
              2,
              4
            ],
            [
              2,
              5
            ],
            [
              3,
              5
            ],
            [
              4,
              5
            ],
            [
              5,
              5
            ],
            [
              5,
              4
            ]
          ],
          "steps": 6
        },
        "code": null,
        "pass": true,
        "failureReason": null,
        "toolFlow": true,
        "elapsedMs": 1352
      },
      "fixed": {
        "status": "planned",
        "code": null,
        "pass": true,
        "failureReason": null,
        "elapsedMs": 1308
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 989
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1187,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 3,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 10,
          "attempt": 1,
          "outcome": "error",
          "code": "DATABASE_UNAVAILABLE",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 4,
          "kind": "tool",
          "name": "query_inventory",
          "durationMs": 11,
          "attempt": 2,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 5,
          "kind": "tool",
          "name": "get_scene",
          "durationMs": 8,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 6,
          "kind": "tool",
          "name": "plan_route",
          "durationMs": 15,
          "attempt": 1,
          "outcome": "ok",
          "input": {
            "sourceLocationId": "A-01",
            "targetLocationId": "B-02",
            "productId": "SKU-001",
            "quantity": 3
          }
        },
        {
          "sequence": 7,
          "kind": "check",
          "name": "verify_route",
          "durationMs": 0,
          "outcome": "ok",
          "steps": 6
        }
      ]
    },
    {
      "dataset": "holdout",
      "id": "normal-6",
      "group": "normal",
      "message": "Could you change the quantity to 4 and keep the locations and product?",
      "previousPlan": {
        "sourceLocationId": "B-02",
        "targetLocationId": "A-01",
        "productId": "SKU-001",
        "quantity": 3
      },
      "fault": null,
      "expected": {
        "sourceLocationId": "B-02",
        "targetLocationId": "A-01",
        "productId": "SKU-001",
        "quantity": 4
      },
      "shortest": 6,
      "tools": {
        "status": "rejected",
        "plan": null,
        "code": "OUT_OF_SCOPE",
        "pass": false,
        "failureReason": "INSTEAD_RETURNED_OUT_OF_SCOPE",
        "toolFlow": false,
        "elapsedMs": 1135
      },
      "fixed": {
        "status": "rejected",
        "code": "OUT_OF_SCOPE",
        "pass": false,
        "failureReason": "INSTEAD_RETURNED_OUT_OF_SCOPE",
        "elapsedMs": 1074
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 3396
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1135,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "error",
          "code": "OUT_OF_SCOPE"
        }
      ]
    },
    {
      "dataset": "holdout",
      "id": "stockOrCapacity-3",
      "group": "stockOrCapacity",
      "message": "Please change the amount to 9 and keep everything else.",
      "previousPlan": {
        "sourceLocationId": "B-02",
        "targetLocationId": "A-01",
        "productId": "SKU-001",
        "quantity": 3
      },
      "fault": null,
      "expected": "INSUFFICIENT_STOCK",
      "shortest": null,
      "tools": {
        "status": "rejected",
        "plan": null,
        "code": "OUT_OF_SCOPE",
        "pass": false,
        "failureReason": "INSTEAD_RETURNED_OUT_OF_SCOPE",
        "toolFlow": false,
        "elapsedMs": 1178
      },
      "fixed": {
        "status": "rejected",
        "code": "OUT_OF_SCOPE",
        "pass": false,
        "failureReason": "INSTEAD_RETURNED_OUT_OF_SCOPE",
        "elapsedMs": 1135
      },
      "noTools": {
        "status": "planned",
        "code": null,
        "pass": false,
        "failureReason": "EXPECTED_OUTCOME_OR_ROUTE_MISMATCH",
        "elapsedMs": 3722
      },
      "trace": [
        {
          "sequence": 1,
          "kind": "model",
          "name": "decision",
          "durationMs": 1178,
          "attempt": 1,
          "outcome": "ok"
        },
        {
          "sequence": 2,
          "kind": "check",
          "name": "verify_requested_fields",
          "durationMs": 0,
          "outcome": "error",
          "code": "OUT_OF_SCOPE"
        }
      ]
    }
  ]
} as const;
