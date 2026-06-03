import * as XLSX from "xlsx";
import { Section, Row, ParsedExcelData, generateId } from "./types";

/**
 * Parse Excel file and convert to FinancialPlan structure
 */
export async function parseExcelFile(file: File): Promise<ParsedExcelData> {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });

    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    // Convert to JSON with headers
    const data: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

    if (data.length === 0) {
        throw new Error("Excel file is empty");
    }

    return parseWorksheetData(data);
}

/**
 * Parse worksheet data into FinancialPlan structure
 */
function parseWorksheetData(data: any[]): ParsedExcelData {
    if (data.length === 0) {
        return { years: [], sections: [] };
    }

    // Detect columns from headers
    const headers = Object.keys(data[0]);

    // Identify year columns (columns that look like years: 4 digits)
    const yearColumns: { header: string; index: number }[] = [];
    const lineItemColumns: string[] = [];
    let scopeColumn: string | null = null;
    let currencyColumn: string | null = null;

    headers.forEach((header, index) => {
        const trimmedHeader = header.trim();
        // Check if header is a 4-digit year (2020-2030 range)
        if (/^20\d{2}$/.test(trimmedHeader)) {
            yearColumns.push({ header: trimmedHeader, index });
        } else if (trimmedHeader.toLowerCase().includes("scope")) {
            scopeColumn = trimmedHeader;
        } else if (trimmedHeader.toLowerCase().includes("currency")) {
            currencyColumn = trimmedHeader;
        } else if (!isTotalRow(trimmedHeader) && trimmedHeader.toLowerCase() !== "total") {
            lineItemColumns.push(trimmedHeader);
        }
    });

    // Sort years chronologically
    yearColumns.sort((a, b) => parseInt(a.header) - parseInt(b.header));
    const years = yearColumns.map(y => y.header);

    // Parse sections and rows
    const sections: Section[] = [];
    let currentSection: Section | null = null;

    data.forEach((row) => {
        const firstColumn = getFirstColumnValue(row);

        // Detect section header
        if (isSectionHeader(firstColumn)) {
            currentSection = {
                name: firstColumn,
                rows: []
            };
            sections.push(currentSection);
            return;
        }

        // Skip total rows
        if (isTotalRow(firstColumn)) {
            return;
        }

        // Skip if no section context
        if (!currentSection) {
            return;
        }

        // Parse data row
        const itemName = lineItemColumns.length > 0
            ? String(row[lineItemColumns[0]] || "").trim()
            : firstColumn;

        if (!itemName) {
            return; // Skip empty rows
        }

        const scope = scopeColumn
            ? String(row[scopeColumn] || "").trim()
            : "";
        const currency = currencyColumn
            ? String(row[currencyColumn] || "HKD").trim()
            : "HKD";

        const values: number[] = yearColumns.map(yearCol => {
            const rawValue = row[yearCol.header];
            const numValue = typeof rawValue === 'number'
                ? rawValue
                : parseFloat(String(rawValue).replace(/[^-\d.]/g, ''));
            return isNaN(numValue) ? 0 : numValue;
        });

        const parsedRow: Row = {
            id: generateId(),
            sectionName: currentSection.name,
            itemName,
            scope,
            currency,
            values
        };

        currentSection.rows.push(parsedRow);
    });

    return { years, sections };
}

/**
 * Get first non-empty column value
 */
function getFirstColumnValue(row: any): string {
    for (const key in row) {
        const value = String(row[key] || "").trim();
        if (value) {
            return value;
        }
    }
    return "";
}

/**
 * Check if a value looks like a section header
 */
function isSectionHeader(value: string): boolean {
    if (!value) return false;
    const upperValue = value.toUpperCase();
    return [
        "CAPEX",
        "OPEX",
        "FINANCIAL BENEFITS",
        "COST SAVING",
        "COST AVOIDANCE",
        "COST SAVING / AVOIDANCE",
        "REVENUE",
        "EXPENSE",
        "INVESTMENT",
        "OPERATIONAL",
        "CAPITAL EXPENDITURE",
        "OPERATING EXPENDITURE"
    ].some(section => upperValue.includes(section));
}

/**
 * Check if a value looks like a total row
 */
function isTotalRow(value: string): boolean {
    if (!value) return false;
    const upperValue = value.toUpperCase();
    return upperValue.includes("TOTAL") || upperValue.includes("SUM") || upperValue.includes("GRAND");
}
