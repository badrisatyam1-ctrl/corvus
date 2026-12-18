import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inRuleOrder } from "../src/lib/ruleOrder.ts";

const rule = (id, position, enabled = true) => ({ id, position, enabled });
const ids = (rows) => rows.map((x) => x.id);

describe("inRuleOrder", () => {
  it("sorts by position without a moved order, and leaves the input alone", () => {
    const rules = [rule(1, 3), rule(2, 1), rule(3, 2)];
    assert.deepEqual(ids(inRuleOrder(rules, null)), [2, 3, 1]);
    assert.deepEqual(ids(rules), [1, 2, 3]);
  });

  it("puts the loaded rules in the moved order, with their loaded state", () => {
    assert.deepEqual(inRuleOrder([rule(1, 1), rule(2, 2, false)], [2, 1]), [rule(2, 2, false), rule(1, 1)]);
  });

  it("leaves out a rule deleted since the move and puts added ones last, by position", () => {
    assert.deepEqual(ids(inRuleOrder([rule(5, 5), rule(4, 4), rule(1, 1), rule(3, 3)], [3, 2, 1])), [3, 1, 4, 5]);
  });
});
