import React, { useState, useCallback } from "react";
import {
    FinancialPlan,
    Section,
    Row,
    createEmptyPlan,
    createSection,
    createRow,
    calculateSectionTotals,
    calculateGrandTotal,
    generateId
} from "./types";
import { parseExcelFile } from "./ExcelParser";

// Import XLSX for type checking
import * as XLSX from "xlsx";

interface FinancialPlanningGridProps {
    initialData?: FinancialPlan;
    notifyOutputChanged: (data: string) => void;
}

/**
 * Main Financial Planning Grid Component
 */
export function FinancialPlanningGrid({
    initialData,
    notifyOutputChanged
}: FinancialPlanningGridProps): React.ReactElement {
    const [plan, setPlan] = useState<FinancialPlan>(initialData || createEmptyPlan());
    const [editingYearIndex, setEditingYearIndex] = useState<number | null>(null);
    const [tempYearValue, setTempYearValue] = useState<string>("");

    // Update plan and notify output changed
    const updatePlan = useCallback((newPlan: FinancialPlan) => {
        setPlan(newPlan);
        notifyOutputChanged(JSON.stringify(newPlan));
    }, [notifyOutputChanged]);

    // Handle file upload
    const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const parsedData = await parseExcelFile(file);

            // Merge Excel data into current plan structure, preserving guidance text
            const newPlan: FinancialPlan = {
                ...plan,
                years: parsedData.years.length > 0 ? parsedData.years : plan.years,
                sections: parsedData.sections.length > 0
                    ? parsedData.sections.map(section => ({
                        ...section,
                        rows: section.rows.map(row => ({
                            ...row,
                            id: generateId() // Ensure unique IDs
                        }))
                    }))
                    : plan.sections
            };

            updatePlan(newPlan);
        } catch (error) {
            alert(`Error parsing Excel file: ${error instanceof Error ? error.message : "Unknown error"}`);
        }

        // Clear file input so same file can be selected again
        event.target.value = "";
    }, [plan, updatePlan]);

    // Add row to section
    const addRow = useCallback((sectionName: string) => {
        const sectionIndex = plan.sections.findIndex(s => s.name === sectionName);
        if (sectionIndex === -1) return;

        const newSections = [...plan.sections];
        const newRow = createRow(sectionName, plan.years.length);
        newSections[sectionIndex].rows.push(newRow);

        updatePlan({
            ...plan,
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Delete row from section
    const deleteRow = useCallback((sectionIndex: number, rowId: string) => {
        const newSections = [...plan.sections];
        newSections[sectionIndex].rows = newSections[sectionIndex].rows.filter(r => r.id !== rowId);
        updatePlan({
            ...plan,
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Update row value
    const updateRowValue = useCallback((sectionIndex: number, rowId: string, field: keyof Row, value: any) => {
        const newSections = [...plan.sections];
        const rowIndex = newSections[sectionIndex].rows.findIndex(r => r.id === rowId);
        if (rowIndex === -1) return;

        (newSections[sectionIndex].rows[rowIndex] as any)[field] = value;
        updatePlan({
            ...plan,
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Update cell value (year column)
    const updateCellValue = useCallback((sectionIndex: number, rowId: string, yearIndex: number, value: number) => {
        const newSections = [...plan.sections];
        const rowIndex = newSections[sectionIndex].rows.findIndex(r => r.id === rowId);
        if (rowIndex === -1) return;

        newSections[sectionIndex].rows[rowIndex].values[yearIndex] = value;
        updatePlan({
            ...plan,
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Add year column
    const addYear = useCallback(() => {
        const lastYear = plan.years.length > 0 ? parseInt(plan.years[plan.years.length - 1]) : 2023;
        const newYear = (lastYear + 1).toString();

        const newSections = plan.sections.map(section => ({
            ...section,
            rows: section.rows.map(row => ({
                ...row,
                values: [...row.values, 0]
            }))
        }));

        updatePlan({
            ...plan,
            years: [...plan.years, newYear],
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Remove year column
    const removeYear = useCallback((yearIndex: number) => {
        if (plan.years.length <= 1) return; // Keep at least one year

        const newYears = plan.years.filter((_, i) => i !== yearIndex);
        const newSections = plan.sections.map(section => ({
            ...section,
            rows: section.rows.map(row => ({
                ...row,
                values: row.values.filter((_, i) => i !== yearIndex)
            }))
        }));

        updatePlan({
            ...plan,
            years: newYears,
            sections: newSections
        });
    }, [plan, updatePlan]);

    // Update year label
    const updateYearLabel = useCallback((index: number, newValue: string) => {
        const newYears = [...plan.years];
        newYears[index] = newValue;
        updatePlan({
            ...plan,
            years: newYears
        });
    }, [plan, updatePlan]);

    // Update guidance text
    {/*const updateGuidanceText = useCallback((newText: string) => {
        updatePlan({
            ...plan,
            guidanceText: newText
        });
    }, [plan, updatePlan]);
    */}
    
    // Calculate totals
    const sectionTotals = plan.sections.map(calculateSectionTotals);
    const grandTotal = calculateGrandTotal(plan.sections);

    return (
        <div className="fp-container">
            
            {/* Guidance Banner */}
            {/*
            <div className="fp-guidance">
                <div className="fp-guidance-header">Guidance</div>
                <textarea
                    className="fp-guidance-text"
                    value={plan.guidanceText}
                    onChange={(e) => updateGuidanceText(e.target.value)}
                    rows={2}
                />
            </div>
            */}

            {/* Excel Upload */}
            <div className="fp-upload">
                <label className="fp-upload-label">
                    Upload Excel file:
                    <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileUpload}
                        className="fp-upload-input"
                    />
                </label>
            </div>

            {/* Table Container */}
            <div className="fp-table-wrapper">
                <table className="fp-table">
                    <thead>
                        <tr className="fp-header-row">
                            <th className="fp-col-line-item">Line Item</th>
                            <th className="fp-col-scope">Scope</th>
                            {plan.years.map((year, index) => (
                                <th key={index} className="fp-col-year">
                                    {editingYearIndex === index ? (
                                        <input
                                            type="text"
                                            value={tempYearValue}
                                            onChange={(e) => setTempYearValue(e.target.value)}
                                            onBlur={() => {
                                                updateYearLabel(index, tempYearValue);
                                                setEditingYearIndex(null);
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    updateYearLabel(index, tempYearValue);
                                                    setEditingYearIndex(null);
                                                }
                                            }}
                                            autoFocus
                                            className="fp-year-input"
                                        />
                                    ) : (
                                        <span
                                            onClick={() => {
                                                setEditingYearIndex(index);
                                                setTempYearValue(year);
                                            }}
                                            className="fp-year-label"
                                            title="Click to edit"
                                        >
                                            {year}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeYear(index);
                                                }}
                                                className="fp-year-remove"
                                                title="Remove year"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    )}
                                </th>
                            ))}
                            <th className="fp-col-actions">
                                <button
                                    onClick={addYear}
                                    className="fp-btn-add-year"
                                    title="Add Year"
                                >
                                    + Year
                                </button>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {plan.sections.map((section, sectionIndex) => (
                            <React.Fragment key={section.name}>
                                {/* Section Header */}
                                <tr className="fp-section-header">
                                    <td colSpan={plan.years.length + 3}>
                                        <span className="fp-section-name">{section.name}</span>
                                        <button
                                            onClick={() => addRow(section.name)}
                                            className="fp-btn-add-row"
                                            title="Add row to this section"
                                        >
                                            + Add Row
                                        </button>
                                    </td>
                                </tr>

                                {/* Section Rows */}
                                {section.rows.map((row) => (
                                    <tr key={row.id} className="fp-data-row">
                                        <td className="fp-col-line-item">
                                            <input
                                                type="text"
                                                value={row.itemName}
                                                onChange={(e) => updateRowValue(sectionIndex, row.id, 'itemName', e.target.value)}
                                                className="fp-input fp-input-line-item"
                                                placeholder="Item name..."
                                            />
                                        </td>
                                        <td className="fp-col-scope">
                                            <input
                                                type="text"
                                                value={row.scope}
                                                onChange={(e) => updateRowValue(sectionIndex, row.id, 'scope', e.target.value)}
                                                className="fp-input fp-input-scope"
                                                placeholder="Scope..."
                                            />
                                        </td>
                                        {row.values.map((value, yearIndex) => (
                                            <td key={yearIndex} className="fp-col-year">
                                                <input
                                                    type="number"
                                                    value={value || ''}
                                                    onChange={(e) => updateCellValue(sectionIndex, row.id, yearIndex, parseFloat(e.target.value) || 0)}
                                                    className="fp-input fp-input-value"
                                                />
                                            </td>
                                        ))}
                                        <td className="fp-col-actions">
                                            <select
                                                value={row.currency}
                                                onChange={(e) => updateRowValue(sectionIndex, row.id, 'currency', e.target.value)}
                                                className="fp-currency-select"
                                            >
                                                <option value="HKD">HKD</option>
                                                <option value="USD">USD</option>
                                                <option value="EUR">EUR</option>
                                                <option value="GBP">GBP</option>
                                                <option value="CNY">CNY</option>
                                                <option value="JPY">JPY</option>
                                            </select>
                                            <button
                                                onClick={() => deleteRow(sectionIndex, row.id)}
                                                className="fp-btn-delete"
                                                title="Delete row"
                                            >
                                                ×
                                            </button>
                                        </td>
                                    </tr>
                                ))}

                                {/* Section Total */}
                                {section.rows.length > 0 && (
                                    <tr className="fp-section-total">
                                        <td colSpan={2} className="fp-total-label">
                                            {section.name} Total
                                        </td>
                                        {sectionTotals[sectionIndex]?.totals.map((total, i) => (
                                            <td key={i} className="fp-col-year fp-total-value">
                                                {total.toLocaleString()}
                                            </td>
                                        ))}
                                        <td className="fp-col-actions"></td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}

                        {/* Grand Total */}
                        {grandTotal.totals.length > 0 && (
                            <tr className="fp-grand-total">
                                <td colSpan={2} className="fp-total-label">
                                    Grand Total
                                </td>
                                {grandTotal.totals.map((total, i) => (
                                    <td key={i} className="fp-col-year fp-total-value">
                                        {total.toLocaleString()}
                                    </td>
                                ))}
                                <td className="fp-col-actions"></td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
