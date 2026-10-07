import { describe, expect, it } from "vitest";
import {
  INVESTIGATION_REPORT_JSON_SCHEMA,
  InvestigationReportSchema,
} from "./investigation.types.js";

describe("investigation report schema", () => {
  it("keeps the constrained-decoding grammar in step with the validator", () => {
    // A field the validator requires but the grammar cannot produce is a run that
    // fails after minutes of inference; a field the grammar produces but the
    // validator rejects is the same. Assert the relationship, not a snapshot.
    const validatorKeys = Object.keys(InvestigationReportSchema.shape).sort();
    const grammarKeys = Object.keys(INVESTIGATION_REPORT_JSON_SCHEMA.properties).sort();
    const requiredKeys = [...INVESTIGATION_REPORT_JSON_SCHEMA.required].sort();

    expect(grammarKeys).toEqual(validatorKeys);
    expect(requiredKeys).toEqual(validatorKeys);
  });

  it("describes every evidence source the validator accepts", () => {
    const source = INVESTIGATION_REPORT_JSON_SCHEMA.properties.evidence.items.properties.source;
    expect([...source.enum].sort()).toEqual(["deployment", "log", "metric", "runbook"]);
  });
});
