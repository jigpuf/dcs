import {
  calculateWireCount,
  createInitialForm,
  formatFeet,
  validateCounts,
  validateLengths,
} from "./wireCountCalc";
import {
  bundleWireTotals,
  duplicatePins,
  parsePinField,
} from "./wireBundles";

function formWith(overrides) {
  const form = createInitialForm();
  const analogBanks = {
    voltage: overrides.analogBanks && overrides.analogBanks.voltage
      ? overrides.analogBanks.voltage
      : form.analogBanks.voltage,
    aoi: overrides.analogBanks && overrides.analogBanks.aoi
      ? overrides.analogBanks.aoi
      : form.analogBanks.aoi,
    aov: overrides.analogBanks && overrides.analogBanks.aov
      ? overrides.analogBanks.aov
      : form.analogBanks.aov,
  };
  return {
    ...form,
    ...overrides,
    counts: { ...form.counts, ...(overrides.counts || {}) },
    modules: { ...form.modules, ...(overrides.modules || {}) },
    analogBanks,
    tcSplit: { ...form.tcSplit, ...(overrides.tcSplit || {}) },
    lengthGroups: { ...form.lengthGroups, ...(overrides.lengthGroups || {}) },
    tcLengthGroups: {
      ...form.tcLengthGroups,
      ...(overrides.tcLengthGroups || {}),
    },
    limitLengthGroups: overrides.limitLengthGroups || form.limitLengthGroups,
    valveOptions: {
      ...form.valveOptions,
      ...(overrides.valveOptions || {}),
    },
  };
}

function analogBank(configId, count, lengthIn) {
  return {
    configId,
    count: String(count),
    lengthGroups: [{ count: String(count), lengthIn: String(lengthIn) }],
  };
}

function valveForm(count, extras = {}) {
  const { valveOptions, limitLengthGroups, ...rest } = extras;
  return formWith({
    counts: { valve: String(count) },
    lengthGroups: { valve: [{ count: String(count), lengthIn: "120" }] },
    ...rest,
    limitLengthGroups:
      limitLengthGroups || [{ count: String(count), lengthIn: "120" }],
    valveOptions: {
      commandLengthIn: "72",
      feedbackLengthIn: "72",
      limitHarnessLengthIn: "72",
      ...(valveOptions || {}),
    },
  });
}

function lengthOf(result, colorKey) {
  const row = result.byColor.find((item) => item.colorKey === colorKey);
  return row ? row.totalLengthPerBox : 0;
}

function countOf(result, colorKey) {
  const row = result.byColor.find((item) => item.colorKey === colorKey);
  return row ? row.wireCountPerBox : 0;
}

function cutQty(result, colorKey, role, cutLengthIn) {
  return result.wires
    .filter(
      (item) =>
        item.colorKey === colorKey &&
        item.role === role &&
        item.cutLengthIn === cutLengthIn
    )
    .reduce((sum, item) => sum + item.count, 0);
}

describe("validation", () => {
  test("rejects negative and fractional channel counts", () => {
    expect(validateCounts(formWith({ counts: { rtd: "-8" } })).join(" ")).toMatch(
      /negative/i
    );
    expect(validateCounts(formWith({ counts: { rtd: "1.5" } })).join(" ")).toMatch(
      /whole number/i
    );
  });

  test("rejects counts that are not whole modules", () => {
    expect(validateCounts(formWith({ counts: { rtd: "4" } })).join(" ")).toMatch(
      /multiple of 8/
    );
    expect(
      validateCounts(
        formWith({
          analogBanks: { voltage: [analogBank("9202-diff", 8, 120)] },
        })
      ).join(" ")
    ).toMatch(/multiple of 16/);
  });

  test("rejects length groups that do not add up", () => {
    const form = formWith({
      analogBanks: {
        voltage: [
          {
            configId: "9202-diff",
            count: "16",
            lengthGroups: [
              { count: "8", lengthIn: "120" },
              { count: "4", lengthIn: "180" },
            ],
          },
        ],
      },
    });
    expect(validateLengths(form).join(" ")).toMatch(/add up to 12/);
  });
});

describe("RTD", () => {
  test("wires a full 9216 with four confirmed colors per channel", () => {
    const result = calculateWireCount(
      formWith({
        counts: { rtd: "8" },
        lengthGroups: { rtd: [{ count: "8", lengthIn: "120" }] },
      })
    );
    expect(result.valid).toBe(true);
    expect(countOf(result, "red")).toBe(8);
    expect(countOf(result, "white")).toBe(8);
    expect(countOf(result, "green")).toBe(8);
    expect(countOf(result, "black")).toBe(8);
    expect(lengthOf(result, "red")).toBe(80);
    expect(result.byColor.find((row) => row.colorKey === "red").totalLengthInPerBox).toBe(960);
    expect(formatFeet(80 / 12)).toBe("6.67");
  });
});

describe("voltage modules and configurations", () => {
  test("9202 differential wires a full module", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { voltage: [analogBank("9202-diff", 16, 120)] },
      })
    );
    expect(result.valid).toBe(true);
    expect(countOf(result, "white")).toBe(16);
    expect(countOf(result, "green")).toBe(16);
    expect(countOf(result, "black")).toBe(4);
    expect(result.breakdown[0].configuration).toBe("Differential");
  });

  test("9205 single-ended wires 32 signal wires plus shared Com and AI Sense", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { voltage: [analogBank("9205-se", 32, 96)] },
      })
    );
    expect(countOf(result, "white")).toBe(32);
    expect(countOf(result, "green")).toBe(0);
    expect(countOf(result, "black")).toBe(3);
    expect(result.breakdown[0].configuration).toBe("Single-ended");
  });

  test("9205 differential wires 16 white and green pairs plus assumed shared Com", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { voltage: [analogBank("9205-diff", 16, 96)] },
      })
    );
    expect(countOf(result, "white")).toBe(16);
    expect(countOf(result, "green")).toBe(16);
    expect(countOf(result, "black")).toBe(2);
    expect(result.assumedColors.join(" ")).toMatch(/Black/);
    expect(result.breakdown[0].configuration).toBe("Differential");
  });

  test("9220 differential wires a full module", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { voltage: [analogBank("9220-diff", 16, 144)] },
      })
    );
    expect(countOf(result, "white")).toBe(16);
    expect(countOf(result, "green")).toBe(16);
    expect(countOf(result, "black")).toBe(5);
  });

  test("a box can mix 9202 and 9205 differential banks", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: {
          voltage: [
            analogBank("9202-diff", 16, 120),
            analogBank("9205-diff", 16, 120),
          ],
        },
      })
    );
    expect(result.valid).toBe(true);
    expect(result.breakdown).toHaveLength(2);
    expect(countOf(result, "white")).toBe(32);
    expect(
      result.modulesNeeded.filter((row) => row.moduleId === "9205")[0]
        .quantityPerBox
    ).toBe(1);
  });
});

describe("load cell and 2x rule", () => {
  test("9237 wires a full module plus Vsup pair at 2x", () => {
    const result = calculateWireCount(
      formWith({
        counts: { loadCell: "4" },
        lengthGroups: { loadCell: [{ count: "4", lengthIn: "180" }] },
      })
    );
    expect(cutQty(result, "red", "Ex+", 180)).toBe(4);
    expect(cutQty(result, "red", "Vsup+", 360)).toBe(1);
    expect(cutQty(result, "black", "Vsup-", 360)).toBe(1);
  });
});

describe("quarter strain", () => {
  test("counts red, white, and black once per channel on a full 9236", () => {
    const result = calculateWireCount(
      formWith({
        counts: { quarterStrain: "8" },
        modules: { quarterStrain: "9236" },
        lengthGroups: { quarterStrain: [{ count: "8", lengthIn: "240" }] },
      })
    );
    expect(countOf(result, "red")).toBe(8);
    expect(countOf(result, "white")).toBe(8);
    expect(countOf(result, "black")).toBe(8);
  });
});

describe("analog out", () => {
  test("9264 voltage out wires a full module", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { aov: [analogBank("9264-vout", 16, 120)] },
      })
    );
    expect(countOf(result, "red")).toBe(16);
    expect(countOf(result, "black")).toBe(17);
    expect(result.breakdown[0].configuration).toBe("Voltage out");
  });

  test("9266 current out wires a full module plus Vsup at 2x", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: { aoi: [analogBank("9266-iout", 8, 120)] },
      })
    );
    expect(cutQty(result, "red", "AO+", 120)).toBe(8);
    expect(cutQty(result, "red", "Vsup", 240)).toBe(1);
    expect(countOf(result, "black")).toBe(9);
    expect(result.breakdown[0].configuration).toBe("Current out");
  });
});

describe("TC", () => {
  test("keeps Type K and Type E alloy separate from hookup red", () => {
    const result = calculateWireCount(
      formWith({
        counts: { tc: "16", rtd: "8" },
        tcSplit: { K: "8", E: "8" },
        tcLengthGroups: {
          K: [{ count: "8", lengthIn: "120" }],
          E: [{ count: "8", lengthIn: "144" }],
        },
        lengthGroups: { rtd: [{ count: "8", lengthIn: "120" }] },
      })
    );
    expect(result.valid).toBe(true);
    expect(countOf(result, "tc-K-yellow")).toBe(8);
    expect(countOf(result, "tc-E-red")).toBe(8);
    expect(countOf(result, "red")).toBe(8);
  });
});

describe("valve", () => {
  test("0 valves skips valve wiring", () => {
    const result = calculateWireCount(
      formWith({
        counts: { rtd: "8", valve: "0" },
        lengthGroups: { rtd: [{ count: "8", lengthIn: "120" }] },
      })
    );
    expect(result.valid).toBe(true);
    expect(result.breakdown.find((item) => item.channelType === "valve")).toBe(
      undefined
    );
  });

  test("rejects a valve count that is not a multiple of 32", () => {
    const result = calculateWireCount(valveForm(16));
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toMatch(/multiple of 32/);
  });

  test("32 valves fully wire one set", () => {
    const result = calculateWireCount(valveForm(32));
    expect(result.valid).toBe(true);
    expect(cutQty(result, "red", "Valve+", 120)).toBe(32);
    expect(cutQty(result, "purple", "Limit Open", 120)).toBe(32);
    expect(cutQty(result, "red", "CMD", 72)).toBe(32);
    expect(cutQty(result, "red", "Vsup", 144)).toBe(4);
    expect(cutQty(result, "white", "Command feedback harness", 72)).toBe(37);
    expect(cutQty(result, "white", "Limit harness", 72)).toBe(37);
  });

  test("64 and 96 valves fully wire two and three sets", () => {
    const two = calculateWireCount(valveForm(64));
    const three = calculateWireCount(valveForm(96));
    expect(cutQty(two, "red", "CMD", 72)).toBe(64);
    expect(cutQty(three, "white", "Limit harness", 72)).toBe(111);
  });

  test("32 valves use one driver board and two output bundles", () => {
    const result = calculateWireCount(valveForm(32));
    const board = result.modulesNeeded.find(
      (row) => row.moduleId === "valveDriver"
    );
    expect(board.quantityPerBox).toBe(1);
    expect(board.channelsEach).toBe(32);
    expect(board.totalChannels).toBe(32);
    const outputs = result.bundles.filter((bundle) =>
      bundle.heading.includes("Valve Driver board")
    );
    expect(outputs).toHaveLength(2);
    expect(outputs[0].heading).toBe("Valve Driver board #1 output 1");
    expect(outputs[1].heading).toBe("Valve Driver board #1 output 2");
    expect(outputs[0].wireCount).toBe(32);
    expect(outputs[1].wireCount).toBe(32);
    expect(outputs[0].rows[0].channel).toBe("1");
    expect(outputs[1].rows[0].channel).toBe("17");
  });

  test("64 valves use two driver boards and four output bundles", () => {
    const result = calculateWireCount(valveForm(64));
    const board = result.modulesNeeded.find(
      (row) => row.moduleId === "valveDriver"
    );
    expect(board.quantityPerBox).toBe(2);
    expect(board.channelsEach).toBe(32);
    const outputs = result.bundles.filter((bundle) =>
      bundle.heading.includes("Valve Driver board")
    );
    expect(outputs.map((bundle) => bundle.heading)).toEqual([
      "Valve Driver board #1 output 1",
      "Valve Driver board #1 output 2",
      "Valve Driver board #2 output 1",
      "Valve Driver board #2 output 2",
    ]);
  });

  test("9476 command connector pins are unique, with Com on pin 19", () => {
    const result = calculateWireCount(valveForm(32));
    const command = result.bundles.find((bundle) =>
      bundle.heading.includes("9476")
    );
    expect(duplicatePins(command)).toEqual([]);
    expect(command.wireCount).toBe(37);
    const com = command.rows.find((row) => row.role === "Com");
    const cmd37 = command.rows.find(
      (row) => row.role === "CMD" && String(row.pin).split("-").includes("37")
    );
    expect(com.pin).toBe("19");
    expect(com.confirmed).toBe(true);
    expect(cmd37.confirmed).toBe(true);
    expect(String(cmd37.pin)).toMatch(/37/);
  });
});

describe("worked mixed example", () => {
  test("matches hand arithmetic for a mixed two-box job", () => {
    const result = calculateWireCount(
      formWith({
        counts: {
          tc: "16",
          rtd: "8",
          loadCell: "4",
          quarterStrain: "8",
          valve: "32",
        },
        modules: { tc: "9213", quarterStrain: "9236" },
        analogBanks: {
          voltage: [
            {
              configId: "9202-diff",
              count: "16",
              lengthGroups: [
                { count: "8", lengthIn: "120" },
                { count: "8", lengthIn: "180" },
              ],
            },
          ],
          aoi: [analogBank("9266-iout", 8, 120)],
          aov: [analogBank("9264-vout", 16, 120)],
        },
        tcSplit: { K: "8", E: "8" },
        tcLengthGroups: {
          K: [{ count: "8", lengthIn: "120" }],
          E: [{ count: "8", lengthIn: "144" }],
        },
        lengthGroups: {
          rtd: [{ count: "8", lengthIn: "96" }],
          loadCell: [{ count: "4", lengthIn: "240" }],
          quarterStrain: [{ count: "8", lengthIn: "72" }],
          valve: [{ count: "32", lengthIn: "120" }],
        },
        limitLengthGroups: [{ count: "32", lengthIn: "120" }],
        valveOptions: {
          commandLengthIn: "72",
          feedbackLengthIn: "72",
          limitHarnessLengthIn: "72",
        },
        boxes: "2",
      })
    );
    expect(result.valid).toBe(true);
    expect(lengthOf(result, "tc-K-yellow")).toBe(80);
    expect(lengthOf(result, "tc-E-purple")).toBe(96);
    expect(lengthOf(result, "red")).toBe(
      64 + 80 + 40 + 48 + 320 + 80 + 20 + 160 + 192 + 48
    );
    expect(lengthOf(result, "white")).toBe(
      64 + 200 + 80 + 48 + 320 + 222 + 222
    );
    expect(lengthOf(result, "purple")).toBe(320);
    expect(
      result.byColor.find((row) => row.colorKey === "red").totalLengthAllBoxes
    ).toBe(lengthOf(result, "red") * 2);
  });
});

describe("split lengths and shared wires", () => {
  test("shared Com uses the longest length on a mixed module", () => {
    const result = calculateWireCount(
      formWith({
        analogBanks: {
          voltage: [
            {
              configId: "9202-diff",
              count: "16",
              lengthGroups: [
                { count: "8", lengthIn: "120" },
                { count: "8", lengthIn: "180" },
              ],
            },
          ],
        },
      })
    );
    expect(cutQty(result, "white", "AI+", 120)).toBe(8);
    expect(cutQty(result, "black", "Com", 180)).toBe(4);
  });
});

describe("box multiplier", () => {
  test("multiplies wire counts and lengths for identical boxes", () => {
    const result = calculateWireCount(
      formWith({
        counts: { rtd: "8" },
        lengthGroups: { rtd: [{ count: "8", lengthIn: "120" }] },
        boxes: "3",
      })
    );
    const red = result.byColor.find((row) => row.colorKey === "red");
    expect(red.wireCountPerBox).toBe(8);
    expect(red.wireCountAllBoxes).toBe(24);
    expect(red.totalLengthAllBoxes).toBe(240);
  });
});

describe("bundles", () => {
  test("parses labeled pin lists and pairs RTD channel 1", () => {
    expect(parsePinField("(Ex+) 1, 3, 5")[0].pins).toEqual([1, 3, 5]);
    const result = calculateWireCount(
      formWith({
        counts: { rtd: "8" },
        lengthGroups: { rtd: [{ count: "8", lengthIn: "120" }] },
      })
    );
    const bundle = result.bundles[0];
    const channelOne = bundle.rows.filter((row) => row.channel === "1");
    expect(channelOne.map((row) => `${row.role}:${row.pin}`)).toEqual([
      "Ex+:1",
      "Sig+:20",
      "Sig-:2",
      "Ex-:21",
    ]);
    expect(bundle.wireCount).toBe(32);
  });

  test("bundle wires match the cut list by color and length", () => {
    const result = calculateWireCount(
      formWith({
        counts: {
          tc: "16",
          rtd: "8",
          loadCell: "4",
          quarterStrain: "8",
          valve: "32",
        },
        analogBanks: {
          voltage: [analogBank("9202-diff", 16, 120)],
          aoi: [analogBank("9266-iout", 8, 120)],
          aov: [analogBank("9264-vout", 16, 120)],
        },
        tcSplit: { K: "16", E: "0" },
        tcLengthGroups: {
          K: [{ count: "16", lengthIn: "120" }],
          E: [{ count: "", lengthIn: "" }],
        },
        lengthGroups: {
          rtd: [{ count: "8", lengthIn: "120" }],
          loadCell: [{ count: "4", lengthIn: "120" }],
          quarterStrain: [{ count: "8", lengthIn: "120" }],
          valve: [{ count: "32", lengthIn: "120" }],
        },
        limitLengthGroups: [{ count: "32", lengthIn: "120" }],
        valveOptions: {
          commandLengthIn: "72",
          feedbackLengthIn: "72",
          limitHarnessLengthIn: "72",
        },
      })
    );
    expect(result.valid).toBe(true);
    const totals = bundleWireTotals(result.bundles);
    result.cutList.forEach((row) => {
      expect(totals[`${row.colorKey}|${row.cutLengthIn}`]).toBe(
        row.quantityPerBox
      );
    });
    result.bundles.forEach((bundle) => {
      expect(duplicatePins(bundle)).toEqual([]);
      expect(bundle.wireCount).toBeGreaterThan(0);
    });
    const rtd = result.bundles.find((bundle) =>
      bundle.heading.includes("9216")
    );
    expect(rtd.wireCount).toBe(32);
    const driver = result.bundles.find((bundle) =>
      bundle.heading.includes("Valve Driver board #1 output 1")
    );
    expect(driver.wireCount).toBe(32);
    const command = result.bundles.find((bundle) =>
      bundle.heading.includes("9476")
    );
    expect(command.wireCount).toBe(37);
  });
});
