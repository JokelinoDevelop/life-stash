import { describe, expect, it } from "vitest";

import { moneyFormatOptions } from "./format";

const format = (value: number, currency: "EUR" | "MKD") =>
  new Intl.NumberFormat("en-GB", moneyFormatOptions(currency)).format(value);

describe(moneyFormatOptions, () => {
  it("shows two decimals whenever a euro amount has cents", () => {
    expect(format(61_383.5, "EUR")).toBe("€61,383.50");
    expect(format(12.34, "EUR")).toBe("€12.34");
  });

  it("drops the decimals of a whole euro amount", () => {
    expect(format(56_800, "EUR")).toBe("€56,800");
  });

  it("shows denars whole", () => {
    expect(format(1_320_000.4, "MKD")).toBe("MKD\u00A01,320,000");
  });
});
