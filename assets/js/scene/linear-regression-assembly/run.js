// ABOUTME: The run this film tells: the data file it read, the two rows its coin held back, the line it fitted and what it printed.
// ABOUTME: It is the run on the projects card. What a visitor can read in the scenes, other than the program itself, comes from here.

// The repository's data/test.csv, line for line: its size, then ten rows of an answer and the number it belongs to.
export const DATA_FILE = ["10,2", "69,2", "98,9", "82,5", "77,5", "71,3", "84,7", "55,1", "94,8", "84,6", "64,2"];
// The film shows a row as a stack of as many slips of paper as its answer, standing at the place its other number says.
export const ROWS = DATA_FILE.slice(1).map((line) => line.split(",").map(Number));

// The rows that the coin held back, counted from nought, and the eight that the line learned from. No other pair gives the line on the card.
export const THE_98 = 1;
export const HELD_BACK = [THE_98, 9];
export const LEARNED = ROWS.map((_, i) => i).filter((i) => !HELD_BACK.includes(i));

const average = (column) => LEARNED.reduce((sum, i) => sum + ROWS[i][column], 0) / LEARNED.length;
export const MEAN = { slips: average(0), place: average(1) };
// The line as the program printed it: what it says at nought, and how much more for each place.
export const START = 55.35224;
export const SLOPE = 4.680597;

// The lines of the program that do what the scenes show: a character less the code for "0", ten times what was there, the two added; the
// coin; a column added up and the sum divided; and where the part that tests begins.
export const LINES = { digit: 192, tenTimes: 202, add: 203, coin: 291, sum: 485, average: 499, test: 840 };
// The part of it that is run in front of the reader in each scene but the last, and how many lines a second: its beginning, the loop that
// reads the file a character at a time, and the loop that adds a column up.
export const RUNS = [{ from: 1, to: 214, pace: 9 }, { from: 181, to: 219, pace: 9 }, { from: 484, to: 494, pace: 6 }];

// What it printed, from "Formula:" to its end, as MARS showed it. The tabs are the program's own, and the two unusual characters in the
// goodbye are U+00BA and U+00B4, which MARS writes as single bytes.
export const OUTPUT = [
  "Formula:",
  "Y = b0 + x1 * b1 + x2 * b2 . . . xn * bn",
  `Y = ${START} + (X1 * ${SLOPE})`,
  "",
  "Actual: 98\tPredicted: 97.477615",
  "",
  "Actual: 64\tPredicted: 64.71343",
  "",
  "",
  "  |\\_/|   ****************************  (\\_/)",
  " / @ @ \\  *     Project Complete!    * (='.'=)",
  "( > \u00ba < ) *         Goodbye!         * (')_(')",
  " `>>x<<\u00b4  *     (Abdullah Mehtab)    *",
  " /  O  \\  *"
];
