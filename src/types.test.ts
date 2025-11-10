import { ConnectionCategory, CategoryResult, StatusUpdate, ColorMap } from "./types";

describe("Types", () => {
  describe("ConnectionCategory enum", () => {
    it("should have correct values", () => {
      expect(ConnectionCategory.EXCELLENT).toBe("excelente");
      expect(ConnectionCategory.ACCEPTABLE).toBe("aceptable");
      expect(ConnectionCategory.DANGEROUS).toBe("peligroso");
      expect(ConnectionCategory.LAG).toBe("lag");
      expect(ConnectionCategory.BAD).toBe("feo");
      expect(ConnectionCategory.UNKNOWN).toBe("desconocido");
    });
  });

  describe("CategoryResult interface", () => {
    it("should accept valid CategoryResult", () => {
      const result: CategoryResult = {
        label: "Internet excelente (30 ms)",
        category: ConnectionCategory.EXCELLENT,
      };

      expect(result.label).toBe("Internet excelente (30 ms)");
      expect(result.category).toBe(ConnectionCategory.EXCELLENT);
    });
  });

  describe("StatusUpdate interface", () => {
    it("should accept valid StatusUpdate", () => {
      const update: StatusUpdate = {
        label: "Internet excelente (30 ms)",
        category: ConnectionCategory.EXCELLENT,
        average: "Promedio: 45ms",
      };

      expect(update.label).toBe("Internet excelente (30 ms)");
      expect(update.category).toBe(ConnectionCategory.EXCELLENT);
      expect(update.average).toBe("Promedio: 45ms");
    });
  });

  describe("ColorMap interface", () => {
    it("should accept valid ColorMap", () => {
      const colors: ColorMap = {
        excelente: "#4caf50",
        aceptable: "#8bc34a",
        peligroso: "#ffc107",
      };

      expect(colors.excelente).toBe("#4caf50");
      expect(colors.aceptable).toBe("#8bc34a");
      expect(colors.peligroso).toBe("#ffc107");
    });

    it("should allow indexing with string", () => {
      const colors: ColorMap = {
        excelente: "#4caf50",
      };

      const category = "excelente";
      expect(colors[category]).toBe("#4caf50");
    });
  });
});
