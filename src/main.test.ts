import { categorize, calculateAverage } from "./main";
import { ConnectionCategory } from "./types";

describe("categorize", () => {
  it("should categorize excellent internet (< 50ms)", () => {
    const result = categorize(30);
    expect(result.category).toBe(ConnectionCategory.EXCELLENT);
    expect(result.label).toBe("Internet excelente (30 ms)");
  });

  it("should categorize excellent internet at boundary (49ms)", () => {
    const result = categorize(49);
    expect(result.category).toBe(ConnectionCategory.EXCELLENT);
    expect(result.label).toBe("Internet excelente (49 ms)");
  });

  it("should categorize acceptable internet (51-129ms)", () => {
    const result = categorize(80);
    expect(result.category).toBe(ConnectionCategory.ACCEPTABLE);
    expect(result.label).toBe("Internet aceptable (80 ms)");
  });

  it("should categorize acceptable internet at lower boundary (51ms)", () => {
    const result = categorize(51);
    expect(result.category).toBe(ConnectionCategory.ACCEPTABLE);
    expect(result.label).toBe("Internet aceptable (51 ms)");
  });

  it("should categorize acceptable internet at upper boundary (129ms)", () => {
    const result = categorize(129);
    expect(result.category).toBe(ConnectionCategory.ACCEPTABLE);
    expect(result.label).toBe("Internet aceptable (129 ms)");
  });

  it("should categorize dangerous internet (130-180ms)", () => {
    const result = categorize(150);
    expect(result.category).toBe(ConnectionCategory.DANGEROUS);
    expect(result.label).toBe("Internet peligroso pero ok (150 ms)");
  });

  it("should categorize dangerous internet at boundaries", () => {
    const lowerBound = categorize(130);
    expect(lowerBound.category).toBe(ConnectionCategory.DANGEROUS);

    const upperBound = categorize(180);
    expect(upperBound.category).toBe(ConnectionCategory.DANGEROUS);
  });

  it("should categorize lag internet (181-200ms)", () => {
    const result = categorize(190);
    expect(result.category).toBe(ConnectionCategory.LAG);
    expect(result.label).toBe("Internet feito, lag notable (190 ms)");
  });

  it("should categorize lag internet at boundaries", () => {
    const lowerBound = categorize(181);
    expect(lowerBound.category).toBe(ConnectionCategory.LAG);

    const upperBound = categorize(200);
    expect(upperBound.category).toBe(ConnectionCategory.LAG);
  });

  it("should categorize bad internet (> 200ms)", () => {
    const result = categorize(250);
    expect(result.category).toBe(ConnectionCategory.BAD);
    expect(result.label).toBe("Internet feo, revisar (250 ms)");
  });

  it("should categorize very high latency", () => {
    const result = categorize(1000);
    expect(result.category).toBe(ConnectionCategory.BAD);
    expect(result.label).toBe("Internet feo, revisar (1000 ms)");
  });

  it("should handle negative values as unknown", () => {
    const result = categorize(-1);
    expect(result.category).toBe(ConnectionCategory.UNKNOWN);
    expect(result.label).toBe("sin datos (-1 ms)");
  });

  it("should handle zero latency", () => {
    const result = categorize(0);
    expect(result.category).toBe(ConnectionCategory.EXCELLENT);
    expect(result.label).toBe("Internet excelente (0 ms)");
  });

  it("should handle boundary case at 50ms", () => {
    const result = categorize(50);
    expect(result.category).toBe(ConnectionCategory.ACCEPTABLE);
    expect(result.label).toBe("Internet aceptable (50 ms)");
  });
});

describe("calculateAverage", () => {
  it("should calculate average of positive numbers", () => {
    const records = [10, 20, 30, 40, 50];
    expect(calculateAverage(records)).toBe(30);
  });

  it("should calculate average and floor the result", () => {
    const records = [10, 15, 20];
    expect(calculateAverage(records)).toBe(15); // (10+15+20)/3 = 15
  });

  it("should calculate average with decimal result and floor it", () => {
    const records = [10, 20, 25];
    expect(calculateAverage(records)).toBe(18); // (10+20+25)/3 = 18.333... floored to 18
  });

  it("should ignore undefined values in circular buffer", () => {
    const records = [10, 20, undefined as unknown as number, 40, 50];
    expect(calculateAverage(records)).toBe(30); // (10+20+40+50)/4 = 30
  });

  it("should ignore negative values", () => {
    const records = [10, 20, -1, 40, 50];
    expect(calculateAverage(records)).toBe(30); // (10+20+40+50)/4 = 30
  });

  it("should handle empty array", () => {
    const records: number[] = [];
    expect(calculateAverage(records)).toBe(0);
  });

  it("should handle array with only undefined values", () => {
    const records = [undefined, undefined, undefined] as unknown as number[];
    expect(calculateAverage(records)).toBe(0);
  });

  it("should handle array with only negative values", () => {
    const records = [-1, -5, -10];
    expect(calculateAverage(records)).toBe(0);
  });

  it("should handle single valid value", () => {
    const records = [42];
    expect(calculateAverage(records)).toBe(42);
  });

  it("should handle sparse array (circular buffer simulation)", () => {
    const records = new Array(10);
    records[0] = 10;
    records[1] = 20;
    records[5] = 30;
    expect(calculateAverage(records)).toBe(20); // (10+20+30)/3 = 20
  });

  it("should handle all zeros", () => {
    const records = [0, 0, 0, 0];
    expect(calculateAverage(records)).toBe(0);
  });

  it("should handle mix of valid and invalid values", () => {
    const records = [
      50,
      undefined as unknown as number,
      100,
      -1,
      75,
      undefined as unknown as number,
    ];
    expect(calculateAverage(records)).toBe(75); // (50+100+75)/3 = 75
  });

  it("should handle large numbers", () => {
    const records = [1000, 2000, 3000];
    expect(calculateAverage(records)).toBe(2000);
  });

  it("should floor fractional averages correctly", () => {
    const records = [10, 11, 12];
    expect(calculateAverage(records)).toBe(11); // (10+11+12)/3 = 11
  });
});
