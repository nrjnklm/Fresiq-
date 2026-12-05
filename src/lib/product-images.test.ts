import { describe, expect, it } from "vitest";
import { CATALOG } from "../../scripts/catalog-data";
import {
  CATEGORY_VISUALS,
  categoryVisual,
  productFallbackMeta,
  productImageFor,
} from "./product-images";

describe("category visual coverage", () => {
  it("has a CATEGORY_VISUALS entry for every top-level catalog category", () => {
    const missing = CATALOG.map((c) => c.name).filter((name) => !CATEGORY_VISUALS[name]);
    expect(missing).toEqual([]);
  });

  it("categoryVisual returns the exact mapped visual for each category", () => {
    for (const c of CATALOG) {
      expect(categoryVisual(c.name)).toBe(CATEGORY_VISUALS[c.name]);
    }
  });
});

describe("product image mapping", () => {
  it("resolves known products to local /products paths", () => {
    expect(productImageFor("Toned Milk")).toMatch(/^\/products\//);
    expect(productImageFor("Salted Butter")).toMatch(/^\/products\//);
    expect(productImageFor("Cold Coffee")).toMatch(/^\/products\//);
  });

  it("always returns a local path (never an external URL)", () => {
    for (const c of CATALOG) {
      for (const sub of c.subs) {
        for (const line of sub.items) {
          const name = line.split("|")[0].trim();
          expect(productImageFor(name)).toMatch(/^\/products\//);
        }
      }
    }
  });

  it("provides an emoji + gradient fallback for every product", () => {
    const fb = productFallbackMeta("Something Unknown");
    expect(fb.emoji).toBeTruthy();
    expect(fb.color).toContain("gradient");
  });
});