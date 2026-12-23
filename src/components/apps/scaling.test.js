import { calculateScaling, formatScaledNumber } from "./scaling";

describe("scaling formulas", () => {
  test("keeps the original 4-20 mA, 0-100 PSI results", () => {
    const result = calculateScaling({
      zero: 0,
      span: 100,
      input: 4,
      minAmp: 4,
      maxAmp: 20,
    });

    expect(result.valid).toBe(true);
    expect(result.currentSlope).toBe(6.25);
    expect(result.currentOffset).toBe(-25);
    expect(result.activeCurrentValue).toBe(0);
    expect(result.voltageSlope).toBe(25);
    expect(result.voltageOffset).toBe(-25);
    expect(result.activeVoltageValue).toBe(0);
    expect(result.deadValue).toBe(-25);
  });

  test("uses Min range and Min mA instead of hardcoded 0 and 4", () => {
    const result = calculateScaling({
      zero: 10,
      span: 110,
      input: 12,
      minAmp: 4,
      maxAmp: 20,
    });

    expect(result.currentSlope).toBe(6.25);
    expect(result.currentOffset).toBe(-15);
    expect(result.activeCurrentValue).toBe(60);
    expect(result.voltageSlope).toBe(25);
    expect(result.voltageOffset).toBe(-15);
    expect(result.activeVoltageValue).toBe(60);
    expect(result.deadValue).toBe(-15);
    expect(result.zeroPoint.value).toBe(10);
    expect(result.spanPoint.value).toBe(110);
  });

  test("supports a non-4 mA minimum signal", () => {
    const result = calculateScaling({
      zero: 0,
      span: 50,
      input: 10,
      minAmp: 0,
      maxAmp: 20,
    });

    expect(result.currentSlope).toBe(2.5);
    expect(result.currentOffset).toBe(0);
    expect(result.activeCurrentValue).toBe(25);
    expect(result.voltageOffset).toBe(0);
    expect(result.deadValue).toBe(0);
  });

  test("guards equal min/max current and invalid inputs", () => {
    expect(
      calculateScaling({
        zero: 0,
        span: 100,
        input: 4,
        minAmp: 20,
        maxAmp: 20,
      }).valid
    ).toBe(false);

    expect(
      calculateScaling({
        zero: "",
        span: 100,
        input: 4,
        minAmp: 4,
        maxAmp: 20,
      }).valid
    ).toBe(false);
  });

  test("formats away floating-point noise and trailing zeros", () => {
    expect(formatScaledNumber(6.25)).toBe("6.25");
    expect(formatScaledNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatScaledNumber(1 / 3)).toBe("0.333333");
    expect(formatScaledNumber(Infinity)).toBe("—");
    expect(formatScaledNumber(NaN)).toBe("—");
  });
});
