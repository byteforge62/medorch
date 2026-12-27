import assert from "node:assert/strict";
import test from "node:test";

import { equipmentKindFor } from "@/features/equipment/lib/equipment-kind";

const DEMO_EQUIPMENT: Array<[string, string, string]> = [
  ["Anaesthesia Workstation", "Anaesthesia", "anaesthesia"],
  ["LED Surgical Light", "Surgical Lighting", "light"],
  ["Surgical Suction Unit", "Suction", "suction"],
  ["Orthopedic Drill System", "Orthopedic Instruments", "drill"],
  ["Cardiac Patient Monitor", "Monitoring", "monitor"],
  ["Defibrillator Unit", "Emergency Equipment", "defibrillator"],
  ["Surgical Microscope", "Neurosurgical Equipment", "microscope"],
  ["Portable Ultrasound", "Imaging", "ultrasound"],
  ["Instrument Sterilizer", "Sterilization", "sterilizer"],
];

test("each known equipment type resolves to its own illustration everywhere", () => {
  for (const [name, category, expected] of DEMO_EQUIPMENT) {
    assert.equal(equipmentKindFor(name, category), expected, name);
    assert.equal(
      equipmentKindFor(name, ""),
      expected,
      `${name} without a category`,
    );
  }
});

test("custom equipment keeps a stable fallback illustration", () => {
  assert.equal(equipmentKindFor("QA Monitor", "Monitoring"), "monitor");
  assert.equal(equipmentKindFor("QA Drill", "Instruments"), "drill");
  assert.equal(equipmentKindFor("QA Ventilator", "Critical Care"), "anaesthesia");
  assert.equal(equipmentKindFor("QA Generic Cart", "Utility"), "generic");
  assert.equal(equipmentKindFor("", ""), "generic");
});
