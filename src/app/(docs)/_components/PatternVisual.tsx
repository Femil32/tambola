import { cn } from "@/lib/utils";

type PatternType =
  | "TOP_ROW"
  | "MIDDLE_ROW"
  | "BOTTOM_ROW"
  | "EARLY_FIVE"
  | "FOUR_CORNERS"
  | "FOUR_CORNERS_ALT"
  | "FULL_HOUSE";

interface PatternVisualProps {
  pattern: PatternType;
  title: string;
  description: string;
  secondaryPattern?: PatternType;
  secondaryDescription?: string;
}

// Valid Tambola ticket: exactly 5 numbers per row, 15 total
// Row 0: Numbers at columns 0, 1, 3, 6, 8
// Row 1: Numbers at columns 1, 2, 4, 5, 7
// Row 2: Numbers at columns 0, 2, 3, 7, 8
const TICKET_NUMBERS: (number | null)[][] = [
  [3, 12, null, 25, null, null, 63, null, 84],
  [null, 18, 22, null, 47, 55, null, 71, null],
  [7, null, 29, 36, null, null, null, 77, 89],
];

// Alternate ticket layout for FOUR_CORNERS_ALT to show corners aren't grid edges
// Row 0: Numbers at columns 1, 3, 4, 6, 7
// Row 1: Numbers at columns 0, 2, 5, 7, 8
// Row 2: Numbers at columns 1, 2, 4, 6, 8
const TICKET_NUMBERS_ALT: (number | null)[][] = [
  [null, 5, null, 19, 28, null, 61, 73, null],
  [2, null, 14, null, null, 48, null, 76, 88],
  [null, 11, 23, null, 39, null, 65, null, 90],
];

// Pattern cells must ONLY highlight positions where actual numbers exist!
// 1 = highlight this cell (must have a number), 0 = not highlighted
const PATTERN_CELLS: Record<PatternType, number[][]> = {
  // TOP_ROW: Highlight all 5 numbers in row 0 (columns 0, 1, 3, 6, 8)
  TOP_ROW: [
    [1, 1, 0, 1, 0, 0, 1, 0, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // MIDDLE_ROW: Highlight all 5 numbers in row 1 (columns 1, 2, 4, 5, 7)
  MIDDLE_ROW: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  // BOTTOM_ROW: Highlight all 5 numbers in row 2 (columns 0, 2, 3, 7, 8)
  BOTTOM_ROW: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 0, 0, 1, 1],
  ],
  // EARLY_FIVE: Any 5 random numbers across the ticket
  // Highlighting: row0 col0(3), row0 col6(63), row1 col2(22), row1 col7(71), row2 col3(36)
  EARLY_FIVE: [
    [1, 0, 0, 0, 0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0, 0, 0, 1, 0],
    [0, 0, 0, 1, 0, 0, 0, 0, 0],
  ],
  // FOUR_CORNERS: First & last number of first & last row
  // Row 0: first=col0(3), last=col8(84)
  // Row 2: first=col0(7), last=col8(89)
  FOUR_CORNERS: [
    [1, 0, 0, 0, 0, 0, 0, 0, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 0, 0, 1],
  ],
  // FOUR_CORNERS_ALT: Using alternate ticket where corners are NOT at grid edges
  // Row 0: first=col1(5), last=col7(73)
  // Row 2: first=col1(11), last=col8(90)
  FOUR_CORNERS_ALT: [
    [0, 1, 0, 0, 0, 0, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 1, 0, 0, 0, 0, 0, 0, 1],
  ],
  // FULL_HOUSE: All 15 numbers highlighted
  FULL_HOUSE: [
    [1, 1, 0, 1, 0, 0, 1, 0, 1],
    [0, 1, 1, 0, 1, 1, 0, 1, 0],
    [1, 0, 1, 1, 0, 0, 0, 1, 1],
  ],
};

// Get the appropriate ticket numbers for a pattern
function getTicketNumbers(pattern: PatternType): (number | null)[][] {
  return pattern === "FOUR_CORNERS_ALT"
    ? TICKET_NUMBERS_ALT
    : TICKET_NUMBERS;
}

export function PatternVisual({
  pattern,
  title,
  description,
  secondaryPattern,
  secondaryDescription,
}: PatternVisualProps) {
  const cells = PATTERN_CELLS[pattern];
  const ticketNumbers = getTicketNumbers(pattern);
  const secondaryCells = secondaryPattern
    ? PATTERN_CELLS[secondaryPattern]
    : null;
  const secondaryTicketNumbers = secondaryPattern
    ? getTicketNumbers(secondaryPattern)
    : null;

  return (
    <div className="not-prose border rounded-lg p-4 bg-muted/50">
      <h4 className="font-semibold text-lg text-foreground mb-1">
        {title}
      </h4>
      <p className="text-sm text-muted-foreground mb-4">
        {description}
      </p>

      <div className="grid grid-rows-3 gap-1 max-w-sm mx-auto">
        {cells.map((row, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-9 gap-1">
            {row.map((cell, colIndex) => {
              const number = ticketNumbers[rowIndex][colIndex];
              const isHighlighted = cell === 1;
              const hasNumber = number !== null;

              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={cn(
                    "aspect-square rounded-sm border text-xs flex items-center justify-center font-medium",
                    isHighlighted && hasNumber
                      ? "bg-primary text-primary-foreground border-primary"
                      : hasNumber
                        ? "bg-card text-card-foreground border-border"
                        : "bg-muted border-border/50",
                  )}
                >
                  {hasNumber ? number : ""}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-primary" />
          <span>Required</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-card border border-border" />
          <span>Number</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-sm bg-muted border border-border/50" />
          <span>Empty</span>
        </div>
      </div>

      {secondaryPattern &&
        secondaryCells &&
        secondaryTicketNumbers && (
          <div className="mt-6">
            <p className="text-sm text-muted-foreground mb-4">
              {secondaryDescription}
            </p>
            <div className="grid grid-rows-3 gap-1 max-w-sm mx-auto">
              {secondaryCells?.map((row, rowIndex) => (
                <div
                  key={rowIndex}
                  className="grid grid-cols-9 gap-1"
                >
                  {row.map((cell, colIndex) => {
                    const number =
                      secondaryTicketNumbers[rowIndex][colIndex];
                    const isHighlighted = cell === 1;
                    const hasNumber = number !== null;

                    return (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className={cn(
                          "aspect-square rounded-sm border text-xs flex items-center justify-center font-medium",
                          isHighlighted && hasNumber
                            ? "bg-primary text-primary-foreground border-primary"
                            : hasNumber
                              ? "bg-card text-card-foreground border-border"
                              : "bg-muted border-border/50",
                        )}
                      >
                        {hasNumber ? number : ""}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-sm bg-primary" />
                <span>Required</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-sm bg-card border border-border" />
                <span>Number</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-sm bg-muted border border-border/50" />
                <span>Empty</span>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
