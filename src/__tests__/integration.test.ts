/**
 * Integration tests for the ping monitor application
 * These tests verify that different components work together correctly
 */

import { categorize, calculateAverage } from "../main";
import { ConnectionCategory, StatusUpdate } from "../types";

describe("Integration Tests", () => {
  describe("Ping monitoring workflow", () => {
    it("should correctly categorize and calculate average for a series of pings", () => {
      // Simulate a series of ping measurements
      const pingResults = [45, 52, 48, 150, 35, 190, 42, 65, 180, 300];
      const records: number[] = [];

      // Process each ping
      for (const ping of pingResults) {
        const { category } = categorize(ping);
        records.push(ping);

        // Verify categorization is correct
        if (ping < 50) {
          expect(category).toBe(ConnectionCategory.EXCELLENT);
        } else if (ping >= 51 && ping <= 129) {
          expect(category).toBe(ConnectionCategory.ACCEPTABLE);
        } else if (ping >= 130 && ping <= 180) {
          expect(category).toBe(ConnectionCategory.DANGEROUS);
        } else if (ping >= 181 && ping <= 200) {
          expect(category).toBe(ConnectionCategory.LAG);
        } else {
          expect(category).toBe(ConnectionCategory.BAD);
        }
      }

      // Verify average calculation
      const average = calculateAverage(records);
      const expectedAverage = Math.floor(
        pingResults.reduce((sum, val) => sum + val, 0) / pingResults.length
      );
      expect(average).toBe(expectedAverage);
    });

    it("should handle transition from good to bad connection", () => {
      const goodPings = [30, 35, 40, 45];
      const badPings = [250, 300, 350, 400];
      const allPings = [...goodPings, ...badPings];

      // Process all pings
      for (const ping of allPings) {
        const result = categorize(ping);
        expect(result.label).toContain(`${ping} ms`);
      }

      // Verify average reflects the degradation
      const average = calculateAverage(allPings);
      expect(average).toBeGreaterThan(calculateAverage(goodPings));
    });

    it("should create proper status updates", () => {
      const testPing = 75;
      const testRecords = [50, 60, 70, 80, 90];

      const { label, category } = categorize(testPing);
      const average = calculateAverage(testRecords);

      const statusUpdate: StatusUpdate = {
        label,
        category,
        average: `Promedio: ${average}ms`,
      };

      expect(statusUpdate).toHaveProperty("label");
      expect(statusUpdate).toHaveProperty("category");
      expect(statusUpdate).toHaveProperty("average");
      expect(statusUpdate.average).toBe("Promedio: 70ms");
    });
  });

  describe("Circular buffer behavior", () => {
    it("should simulate circular buffer with limited size", () => {
      const maxSize = 5;
      const records: number[] = new Array<number>(maxSize);
      let index = 0;

      // Add more items than buffer size
      const values = [10, 20, 30, 40, 50, 60, 70, 80];

      for (const value of values) {
        records[index] = value;
        index = (index + 1) % maxSize;
      }

      // Buffer should contain last 5 values: 40, 50, 60, 70, 80
      // but in positions: [60, 70, 80, 40, 50]
      const expectedValues = [60, 70, 80, 40, 50];
      expect(records).toEqual(expectedValues);

      // Average should be calculated correctly
      const average = calculateAverage(records);
      expect(average).toBe(Math.floor((60 + 70 + 80 + 40 + 50) / 5));
    });

    it("should handle partial fills of circular buffer", () => {
      const maxSize = 10;
      const records: number[] = new Array<number>(maxSize);
      let index = 0;

      // Add only 3 items
      const values = [100, 200, 300];

      for (const value of values) {
        records[index] = value;
        index = (index + 1) % maxSize;
      }

      // Average should only include the 3 values
      const average = calculateAverage(records);
      expect(average).toBe(200); // (100 + 200 + 300) / 3 = 200
    });
  });

  describe("Edge cases and error handling", () => {
    it("should handle rapid quality changes", () => {
      const volatilePings = [30, 250, 40, 300, 35, 280];
      const categories = volatilePings.map((ping) => categorize(ping).category);

      expect(categories).toEqual([
        ConnectionCategory.EXCELLENT,
        ConnectionCategory.BAD,
        ConnectionCategory.EXCELLENT,
        ConnectionCategory.BAD,
        ConnectionCategory.EXCELLENT,
        ConnectionCategory.BAD,
      ]);
    });

    it("should maintain accuracy with very large datasets", () => {
      // Generate 1000 ping values
      const largePingSet = Array.from({ length: 1000 }, (_, i) => (i % 200) + 10);

      let totalSum = 0;
      let count = 0;

      for (const ping of largePingSet) {
        const result = categorize(ping);
        expect(result).toHaveProperty("category");
        expect(result).toHaveProperty("label");
        totalSum += ping;
        count++;
      }

      // Verify average calculation is consistent
      const calculatedAverage = calculateAverage(largePingSet);
      const expectedAverage = Math.floor(totalSum / count);
      expect(calculatedAverage).toBe(expectedAverage);
    });

    it("should handle boundary values correctly in workflow", () => {
      const boundaryValues = [0, 49, 50, 51, 129, 130, 180, 181, 200, 201];

      for (const value of boundaryValues) {
        const result = categorize(value);
        expect(result).toHaveProperty("category");
        expect(result).toHaveProperty("label");
        expect(result.label).toContain(value.toString());
      }

      const average = calculateAverage(boundaryValues);
      expect(average).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Real-world scenarios", () => {
    it("should handle typical home internet quality", () => {
      // Simulate typical home internet: mostly good with occasional spikes
      const typicalPings = [
        25, 28, 30, 32, 27, 29, 150, 35, 33, 31, 28, 200, 30, 27, 29, 31, 35, 28, 300, 32,
      ];

      const categories = typicalPings.map((ping) => categorize(ping).category);
      const excellentCount = categories.filter(
        (c) => c === ConnectionCategory.EXCELLENT
      ).length;

      // Most should be excellent
      expect(excellentCount).toBeGreaterThan(typicalPings.length / 2);

      // Average should still be reasonable
      const average = calculateAverage(typicalPings);
      expect(average).toBeLessThan(100); // Despite spikes, average should be good
    });

    it("should handle unstable connection", () => {
      // Simulate unstable connection with high variance
      const unstablePings = [50, 150, 80, 200, 90, 180, 100, 250, 70, 300];

      const categories = unstablePings.map((ping) => categorize(ping).category);

      // Should have variety of categories
      const uniqueCategories = new Set(categories);
      expect(uniqueCategories.size).toBeGreaterThan(2);

      // Average should reflect poor quality
      const average = calculateAverage(unstablePings);
      expect(average).toBeGreaterThan(100);
    });

    it("should detect connection recovery", () => {
      const poorStart = [300, 280, 290, 310, 295];
      const goodEnd = [40, 35, 38, 42, 36];
      const fullSequence = [...poorStart, ...goodEnd];

      const startAverage = calculateAverage(poorStart);
      const endAverage = calculateAverage(goodEnd);
      const fullAverage = calculateAverage(fullSequence);

      // Start should be much worse than end
      expect(startAverage).toBeGreaterThan(endAverage * 5);

      // Full average should be between start and end
      expect(fullAverage).toBeGreaterThan(endAverage);
      expect(fullAverage).toBeLessThan(startAverage);
    });
  });
});
