import {
  calculateResistanceFromBands,
  decodeCapacitorCode,
  formatResistance,
  formatSignificantNumber,
  resistanceToColorBands,
} from "./resCaps";

describe("resistor band to value", () => {
  test("reads a 4-band 4.7 kΩ resistor", () => {
    const result = calculateResistanceFromBands({
      bandCount: 4,
      stripeOne: "yellow",
      stripeTwo: "violet",
      stripeThree: "black",
      multiplier: "red",
      tolerance: "gold",
    });

    expect(result.text).toBe("4.7 kΩ ±5%");
  });

  test("treats gold and silver multipliers as 0.1 and 0.01", () => {
    const gold = calculateResistanceFromBands({
      bandCount: 4,
      stripeOne: "yellow",
      stripeTwo: "violet",
      multiplier: "gold",
      tolerance: "gold",
    });
    const silver = calculateResistanceFromBands({
      bandCount: 4,
      stripeOne: "yellow",
      stripeTwo: "violet",
      multiplier: "silver",
      tolerance: "gold",
    });

    expect(gold.text).toBe("4.7 Ω ±5%");
    expect(silver.text).toBe("0.47 Ω ±5%");
  });

  test("supports 5-band resistors and standard tolerances", () => {
    const result = calculateResistanceFromBands({
      bandCount: 5,
      stripeOne: "yellow",
      stripeTwo: "violet",
      stripeThree: "black",
      multiplier: "brown",
      tolerance: "brown",
    });

    expect(result.text).toBe("4.7 kΩ ±1%");
  });

  test("formats large and small values without floating-point noise", () => {
    expect(formatResistance(4700)).toBe("4.7 kΩ");
    expect(formatResistance(0.47)).toBe("0.47 Ω");
    expect(formatResistance(1000000)).toBe("1 MΩ");
    expect(formatResistance(2200000000)).toBe("2.2 GΩ");
  });
});

describe("resistance value to color bands", () => {
  test("encodes decimal values under 10 Ω", () => {
    expect(resistanceToColorBands("4.7", 4, "gold").colors).toEqual([
      "yellow",
      "violet",
      "gold",
      "gold",
    ]);
    expect(resistanceToColorBands("0.47", 4, "gold").colors).toEqual([
      "yellow",
      "violet",
      "silver",
      "gold",
    ]);
  });

  test("encodes 5-band values", () => {
    expect(resistanceToColorBands("4.7", 5, "gold").colors).toEqual([
      "yellow",
      "violet",
      "black",
      "silver",
      "gold",
    ]);
    expect(resistanceToColorBands("4700", 5, "brown").colors).toEqual([
      "yellow",
      "violet",
      "black",
      "brown",
      "brown",
    ]);
  });

  test("rejects zero, negative, and out-of-range values", () => {
    expect(resistanceToColorBands("0", 4).error).toMatch(/greater than 0/);
    expect(resistanceToColorBands("-10", 4).error).toMatch(/greater than 0/);
    expect(resistanceToColorBands("0.01", 4).error).toMatch(/outside the 4-band/);
    expect(resistanceToColorBands("0.47", 5).error).toMatch(/outside the 5-band/);
    expect(resistanceToColorBands("abc", 4).error).toMatch(/numeric/);
  });
});

describe("capacitor 3-digit codes", () => {
  test("decodes 474 without floating-point noise", () => {
    const decoded = decodeCapacitorCode("474");

    expect(formatSignificantNumber(decoded.pF)).toBe("470000");
    expect(formatSignificantNumber(decoded.nF)).toBe("470");
    expect(formatSignificantNumber(decoded.uF)).toBe("0.47");
  });

  test("decodes 104 and special multipliers 8 and 9", () => {
    expect(decodeCapacitorCode("104").pF).toBe(100000);
    expect(formatSignificantNumber(decodeCapacitorCode("104").uF)).toBe("0.1");
    expect(formatSignificantNumber(decodeCapacitorCode("478").pF)).toBe("0.47");
    expect(formatSignificantNumber(decodeCapacitorCode("479").pF)).toBe("4.7");
  });

  test("validates incomplete or invalid codes", () => {
    expect(decodeCapacitorCode("47").error).toMatch(/3-digit/);
    expect(decodeCapacitorCode("").error).toBe("");
  });
});
