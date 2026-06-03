/**
 * Data types for the Financial Planning Grid PCF Control
 */

export interface FinancialPlan {
    guidanceText: string;
    years: string[];
    sections: Section[];
}

export interface Section {
    name: string;
    rows: Row[];
}

export interface Row {
    id: string;
    sectionName: string;
    itemName: string;
    scope: string;
    currency: string;
    values: number[];
}

export interface ParsedExcelData {
    years: string[];
    sections: Section[];
}

export interface SectionTotal {
    sectionName: string;
    totals: number[];
}

export interface CurrencyTotal {
    currency: string;
    totals: number[];
}

export interface GrandTotal {
    totals: number[];
}

/**
 * Generate a unique ID for rows
 */
export function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

/**
 * Create empty financial plan
 */
export function createEmptyPlan(): FinancialPlan {
    return {
        guidanceText: "Where contracts with 3rd party vendors > 3 years, include minimum commitment value...",
        years: ["2021", "2022", "2023", "2024"],
        sections: [
            createSection("CAPEX"),
            createSection("OPEX"),
            createSection("Financial Benefits"),
            createSection("Cost Saving / Avoidance")
        ]
    };
}

/**
 * Create empty section
 */
export function createSection(name: string): Section {
    return {
        name,
        rows: []
    };
}

/**
 * Create empty row
 */
export function createRow(sectionName: string, yearCount: number): Row {
    return {
        id: generateId(),
        sectionName,
        itemName: "",
        scope: "",
        currency: "HKD",
        values: new Array(yearCount).fill(0)
    };
}

/**
 * Calculate section totals
 */
export function calculateSectionTotals(section: Section): SectionTotal {
    const totals = section.rows.length > 0
        ? section.rows[0].values.map((_, colIndex) =>
            section.rows.reduce((sum, row) => sum + (Number(row.values[colIndex]) || 0), 0)
        )
        : [];
    return { sectionName: section.name, totals };
}

/**
 * Calculate currency totals across all sections
 */
export function calculateCurrencyTotals(sections: Section[]): CurrencyTotal[] {
    const currencyMap = new Map<string, number[]>();

    sections.forEach(section => {
        section.rows.forEach(row => {
            if (!currencyMap.has(row.currency)) {
                currencyMap.set(row.currency, new Array(row.values.length).fill(0));
            }
            const currentTotals = currencyMap.get(row.currency)!;
            row.values.forEach((value, index) => {
                currentTotals[index] += Number(value) || 0;
            });
            currencyMap.set(row.currency, currentTotals);
        });
    });

    return Array.from(currencyMap.entries()).map(([currency, totals]) => ({
        currency,
        totals
    }));
}

/**
 * Calculate grand total across all sections
 */
export function calculateGrandTotal(sections: Section[]): GrandTotal {
    const yearCount = sections[0]?.rows[0]?.values.length || 0;
    const totals = new Array(yearCount).fill(0);

    sections.forEach(section => {
        section.rows.forEach(row => {
            row.values.forEach((value, index) => {
                totals[index] += Number(value) || 0;
            });
        });
    });

    return { totals };
}
