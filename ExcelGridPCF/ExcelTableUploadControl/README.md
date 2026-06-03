# Financial Planning Grid PCF Control

A PowerApps Component Framework (PCF) control for financial planning that works in both canvas apps and model-driven apps.

## Features

- **Excel Import** - Upload .xlsx/.xls files and parse them into editable tables
- **Dynamic Sections** - Supports CAPEX, OPEX, Financial Benefits, and Cost Saving/Avoidance sections
- **Editable Grid** - Modify line items, scope, currency, and year values
- **Year Management** - Add/remove year columns with editable labels
- **Totals Calculation** - Automatic calculation of section totals and grand totals
- **Row Operations** - Add and delete rows within each section
- **Two-Way Binding** - Load existing data and emit changes back to Power Apps

## Quick Start

### Prerequisites

- PowerApps CLI (`pac`) installed
- Node.js and npm
- Access to a Power Platform environment

### Build

```bash
# Build the PCF control
pac pcf build --force

# Push to your environment for testing
pac pcf push --publisher-prefix contoso
```

### Usage

#### Canvas Apps

1. Add the custom component to your canvas app
2. Set **Input Data** property to a variable containing JSON data
3. Set **Output Data** property to update that variable when changes occur
4. Save the variable to Dataverse using `Patch()` or `UpdateIf()`

See [docs/CANVAS-APP-GUIDE.md](docs/CANVAS-APP-GUIDE.md) for detailed instructions.

#### Model-Driven Apps

1. Add the control to a form field
2. Bind both **Input Data** and **Output Data** to a text field
3. The control will automatically save changes to the form field

See [docs/MODEL-DRIVEN-APP-GUIDE.md](docs/MODEL-DRIVEN-APP-GUIDE.md) for detailed instructions.

## Documentation

- [Canvas App Configuration](docs/CANVAS-APP-GUIDE.md) - Power Fx formulas and patterns
- [Model-Driven App Configuration](docs/MODEL-DRIVEN-APP-GUIDE.md) - Form binding and security
- [Dataverse Schema Options](docs/DATAVERSE-SCHEMA.md) - JSON blob vs normalized storage comparison
- [CLAUDE.md](CLAUDE.md) - Architecture and development notes

## Data Format

The control accepts/produces JSON in this structure:

```json
{
    "guidanceText": "Guidance for users...",
    "years": ["2024", "2025", "2026"],
    "sections": [
        {
            "name": "CAPEX",
            "rows": [
                {
                    "id": "unique-id",
                    "sectionName": "CAPEX",
                    "itemName": "Infrastructure",
                    "scope": "Core platform",
                    "currency": "HKD",
                    "values": [1000, 2000, 3000]
                }
            ]
        }
    ]
}
```

## Architecture

- **React + TypeScript** for UI components
- **SheetJS (xlsx)** for Excel parsing
- **CSS Grid/Flexbox** for table layout
- **PCF StandardControl** lifecycle for Power Apps integration

## File Structure

```
├── ControlManifest.Input.xml    # PCF manifest
├── index.ts                     # PCF lifecycle implementation
├── components.tsx              # React UI components
├── types.ts                    # TypeScript interfaces
├── ExcelParser.ts              # Excel parsing logic
├── css/
│   └── FinancialPlanningGrid.css  # Styles
├── docs/                       # Documentation
└── generated/                  # Auto-generated types
```

## License

[Your License Here]
