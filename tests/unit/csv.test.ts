import { describe, expect, it } from "vitest";
import { csvEscape, toCsv } from "@/lib/csv";

describe("csvEscape", () => {
  it("returns empty strings for nullish values", () => {
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
  });

  it("passes simple values through", () => {
    expect(csvEscape("Maplewood")).toBe("Maplewood");
    expect(csvEscape(42)).toBe("42");
    expect(csvEscape(false)).toBe("false");
  });

  it("quotes values containing commas, quotes or newlines", () => {
    expect(csvEscape("Doe, Jane")).toBe('"Doe, Jane"');
    expect(csvEscape('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvEscape("line one\nline two")).toBe('"line one\nline two"');
    expect(csvEscape("crlf\r\nbreak")).toBe('"crlf\r\nbreak"');
  });
});

describe("toCsv", () => {
  it("builds a CRLF-delimited document with a header row", () => {
    const csv = toCsv(
      ["Name", "Note"],
      [
        ["Aisha Bello", "Paid, in full"],
        ["Noah Kim", 'Said "thanks"'],
        ["Zanele Ndlovu", null],
      ]
    );
    expect(csv).toBe(
      [
        "Name,Note",
        'Aisha Bello,"Paid, in full"',
        'Noah Kim,"Said ""thanks"""',
        "Zanele Ndlovu,",
      ].join("\r\n") + "\r\n"
    );
  });

  it("handles an empty row set", () => {
    expect(toCsv(["A", "B"], [])).toBe("A,B\r\n");
  });
});
