# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **PowerApps Component Framework (PCF)** control for financial planning that supports:
- Excel file import (.xlsx, .xls)
- Dynamic financial planning grid with editable rows and columns
- Section-based organization (CAPEX, OPEX, Financial Benefits, Cost Saving/Avoidance)
- Year columns with totals calculation
- Two-way data binding for both **canvas apps** and **model-driven apps**

The control uses **React + TypeScript** and stores data as JSON that can be persisted to Dataverse.

## File Structure

```
FinancialPlanningGrid/
├── ControlManifest.Input.xml     # PCF manifest with input/output bindings
├── index.ts                      # PCF lifecycle implementation (React mounting)
├── components.tsx               # React components (main grid UI)
├── types.ts                     # TypeScript interfaces and utility functions
├── ExcelParser.ts               # SheetJS Excel parsing logic
├── css/
│   └── FinancialPlanningGrid.css # Component styles
├── generated/
│   └── ManifestTypes.d.ts       # Auto-generated from manifest
└── docs/
    ├── CANVAS-APP-GUIDE.md      # Canvas app configuration
    ├── MODEL-DRIVEN-APP-GUIDE.md # Model-driven app configuration
    └── DATAVERSE-SCHEMA.md      # Storage options comparison
```

## Build Commands

| Task | Command |
|------|---------|
| Build | `pac pcf build --force` |
| Watch/Rebuild | `pac pcf build --force --watch` |
| Test locally | `pac pcf push --publisher-prefix contoso` |
| Package for deployment | `pac solution init --publisher-name contoso --publisher-prefix contoso && pac solution add-reference --path . && pac solution sync` |

**Prerequisites**: PowerApps CLI (`pac`) must be installed and authenticated.

## Architecture

### PCF Lifecycle (index.ts)

Implements `ComponentFramework.StandardControl<IInputs, IOutputs>`:

1. **init()** - Creates React root, mounts component with initial data
2. **updateView()** - Handles input property changes (for loading saved data)
3. **getOutputs()** - Returns `{ outputData: string }` with current JSON state
4. **destroy()** - Unmounts React root

### React Component (components.tsx)

**FinancialPlanningGrid** - Main component managing state:

| Region | Function |
|--------|----------|
| State | Uses React `useState` for `plan` (FinancialPlan) |
| Excel Import | `handleFileUpload()` - Parses Excel via SheetJS |
| Row Operations | `addRow()`, `deleteRow()` - Add/remove rows per section |
| Year Management | `addYear()`, `removeYear()`, `updateYearLabel()` - Dynamic year columns |
| Cell Editing | `updateCellValue()`, `updateRowValue()` - Edit row data |
| Totals | Calculates section totals and grand total from current data |

### Data Model (types.ts)

```typescript
interface FinancialPlan {
    guidanceText: string;      // Editable guidance banner
    years: string[];           // Dynamic year labels (e.g., ["2024", "2025"])
    sections: Section[];       // CAPEX, OPEX, etc.
}

interface Section {
    name: string;              // "CAPEX", "OPEX", "Financial Benefits", "Cost Saving / Avoidance"
    rows: Row[];
}

interface Row {
    id: string;                // Unique generated ID
    sectionName: string;       // Reference to section
    itemName: string;          // Line item name
    scope: string;             // Scope description
    currency: string;          // HKD, USD, EUR, GBP, CNY, JPY
    values: number[];          // Values per year column
}
```

### Excel Import (ExcelParser.ts)

- Uses **SheetJS (xlsx)** library
- Detects headers automatically from first row
- Identifies year columns (4-digit format: 2020-2030)
- Identifies sections via keyword matching ("CAPEX", "OPEX", etc.)
- Skips total rows (rows with "Total", "Sum", "Grand" in first column)
- Transforms into FinancialPlan structure

### Manifest Binding

**ControlManifest.Input.xml** defines two properties:

| Property | Type | Direction | Purpose |
|----------|------|-----------|---------|
| `inputData` | SingleLine.Text | bound | Load existing financial plan JSON |
| `outputData` | SingleLine.Text | output | Emit updated JSON when data changes |

**Canvas App**: Bind `inputData` to variable, bind `outputData` to update that variable.

**Model-Driven**: Bind both to same text field; form dirty state triggers auto-save.

## Key Implementation Patterns

### React State Management

```typescript
// State update triggers notifyOutputChanged
const updatePlan = useCallback((newPlan: FinancialPlan) => {
    setPlan(newPlan);
    notifyOutputChanged(JSON.stringify(newPlan));
}, [notifyOutputChanged]);
```

### Handling Input Changes

```typescript
public updateView(context: ComponentFramework.Context<IInputs>): void {
    const newInputData = this.parseInputData(context.parameters.inputData?.raw);
    // Only update if actually changed to avoid loops
    if (JSON.stringify(newInputData) !== JSON.stringify(this.inputData)) {
        this.inputData = newInputData;
        this.renderReactComponent();
    }
}
```

### Excel Parsing

Year column detection uses regex `/^20\d{2}$/` (2020-2030 range). Sections detected by keywords in first column matching known patterns ("CAPEX", "OPEX", etc.).

## Styling

CSS uses **BEM-style naming** with `fp-` prefix:
- `.fp-container` - Main container
- `.fp-table-wrapper` - Scrollable table container
- `.fp-section-header` - Section header rows
- `.fp-section-total`, `.fp-grand-total` - Calculated totals

Horizontal scrolling enabled via `overflow-x: auto` on table wrapper.

## Deployment Patterns

### Canvas Apps
- Bind Input Data to a context variable
- Bind Output Data to update that variable: `UpdateContext({var: FinancialPlanningGrid1.OutputData})`
- Save variable to Dataverse text field using `Patch()` or `UpdateIf()`

### Model-Driven Apps
- Bind both Input and Output to same text field on form
- Form auto-save triggers on `notifyOutputChanged()` automatically
- Field size: Use **Multiple Lines of Text** for plans > 4000 chars

## Storage Recommendations

**JSON Blob Storage (Recommended)** - Store entire plan in single text field:
- Simpler PCF implementation
- Fast single API call
- Works well for canvas and model-driven apps
- Trade-off: Not queryable by line item

**Normalized Schema** - Separate tables for plan/section/row/year:
- Complex reporting on line items
- Row-level security
- Trade-off: Complex PCF, many API calls

See `docs/DATAVERSE-SCHEMA.md` for detailed comparison.

## Important Notes

- `generated/ManifestTypes.d.ts` is auto-generated - run `pac pcf build` after manifest changes
- The control implements **two-way binding** by comparing input JSON strings in `updateView()`
- Excel import only processes the **first worksheet**
- Year columns are editable by click; click the × to remove years
- Row deletion uses the × button in the actions column
- Currency dropdown allows HKD, USD, EUR, GBP, CNY, JPY
