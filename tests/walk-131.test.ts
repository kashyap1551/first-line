import { describe, expect, it } from "vitest";
import { OWN } from "../lib/own-copy";
import { looksGerman } from "../lib/own-articles";
import { monthlyCost } from "../lib/own-cost";

// Step 131: the repairs of the second walk. Worked out by hand.

describe("German is noticed, so that it can be said before anything is asked", () => {
  it.each([
    "Unter Team klicken Sie auf Einladen und geben die E-Mail-Adresse ein. Nur Inhaber sehen die Rechnungen.",
    "Alle Daten liegen auf Servern in Frankfurt am Main. Sie können den Tarif zum Ende des Monats kündigen.",
  ])("German: %s", (text) => expect(looksGerman(text)).toBe(true));

  it.each([
    "We are open Tuesday to Friday. Please cancel at least 24 hours before your visit.",
    "Batteries die quickly in the cold. Keep the spare ones in a den or a warm bag.",
    "Nous livrons dans un délai de trois jours ouvrables dans toute la France.",
    "Die cut stickers cost 2 euros.",
    "",
  ])("not German: %s", (text) => expect(looksGerman(text)).toBe(false));

  it("the chat says English only before a question is typed", () => {
    expect(OWN.chatNotice).toContain("in English for now");
    expect(OWN.english).toContain("English");
  });
});

describe("what a month could cost", () => {
  // 500 questions, half confirmed: 250 solved × 50 cents = €125.00.
  // 333 questions, 40 %: 133.2, so 133 solved × 50 cents = €66.50.
  it.each<[string, string, number, number, number]>([
    ["500", "50", 50, 250, 12_500],
    ["333", "40", 50, 133, 6_650],
    ["1000", "30", 99, 300, 29_700],
    ["0", "50", 50, 0, 0],
    ["500", "50", 0, 250, 0],
  ])("%s questions, %s %% confirmed, at %i cents", (questions, share, price, solved, cents) => {
    expect(monthlyCost(questions, share, price)).toEqual({ solved, cents });
  });

  it.each([["", "50"], ["abc", "50"], ["-5", "50"], ["500", "101"], ["500", ""], ["1.5", "50"], ["99999999", "50"]])(
    "no figure for %j and %j",
    (questions, share) => expect(monthlyCost(questions, share, 50)).toBeNull(),
  );
});
