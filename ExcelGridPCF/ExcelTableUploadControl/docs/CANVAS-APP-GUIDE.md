# Canvas App Configuration Guide

This guide explains how to use the Financial Planning Grid PCF control in Canvas Apps.

## Overview

In canvas apps, the PCF control functions as a custom component that:
- Accepts JSON data via the **Input Data** property
- Outputs JSON data via the **Output Data** property when the user makes changes
- Requires Power Fx formulas to bind data and handle persistence

## Prerequisites

1. The PCF control must be built and imported into your environment
2. Use `pac pcf push` or deploy via a solution

## Canvas App Configuration

### Step 1: Add the PCF Control to Your App

1. Go to **Insert** → **Custom** → **ExcelTableUploadControl** (or search "Financial Planning Grid")
2. The control will appear on your canvas

### Step 2: Data Binding Pattern

The recommended approach for canvas apps is to use a local variable for editing, then save to Dataverse on a specific action (like a Save button).

#### Initialize Default Data

In the **OnStart** property of your app:

```powerapps
// Initialize with default empty structure
Set(varFinancialPlan, JSON({
    guidanceText: "Where contracts with 3rd party vendors > 3 years, include minimum commitment value...",
    years: ["2024", "2025", "2026", "2027"],
    sections: [
        {
            name: "CAPEX",
            rows: []
        },
        {
            name: "OPEX",
            rows: []
        }
    ]
}));
```

#### Bind Input Data

Set the PCF control's **Input Data** property to the variable:

```powerapps
varFinancialPlan
```

#### Capture Output Changes

Set the PCF control's **Output Data** property to update the variable:

```powerapps
Set(varFinancialPlan, FinancialPlanningGrid1.OutputData)
```

**Important**: In canvas apps, when `notifyOutputChanged()` is triggered by the PCF, the Output Data property updates. You must explicitly assign this back to your variable.

### Step 3: Save to Dataverse

#### Option A: Single Text Field (JSON Blob) - Recommended for Canvas Apps

Store the entire financial plan as JSON in a text field.

**Advantages:**
- Simple schema (single field)
- Fast read/write
- All data travels together

**Disadvantages:**
- Not queryable via Dataverse views
- No granular permissions per section

**Power Fx Save Formula:**

```powerapps
Patch(
    FinancialPlans,
    Defaults(FinancialPlans),
    {
        Title: txtPlanTitle.Text,
        PlanData: varFinancialPlan,  // Store entire JSON
        Modified: Now()
    }
);
Notify("Saved successfully!", NotificationType.Success);
```

**Power Fx Load Formula:**

```powerapps
Set(varFinancialPlan, First(Filter(FinancialPlans, ID = selectedPlanId)).PlanData)
```

#### Option B: Related Records (Normalized Schema)

Store data in related tables for reporting.

**Schema:**
- `FinancialPlan` (parent table)
- `FinancialSection` (child table: Plan -> Sections 1:N)
- `FinancialRow` (child table: Section -> Rows 1:N)

**Advantages:**
- Queryable via Dataverse views
- Better for reporting
- Granular permissions possible

**Disadvantages:**
- Complex save/load logic required
- More API calls
- Power Fx formula is complex

### Step 4: Complete Implementation Example

#### App OnStart

```powerapps
// Load existing record if editing
If(
    !IsBlank(Param("planId")),
    Set(varPlanId, GUID(Param("planId")));
    Set(varRecord, LookUp(FinancialPlans, PlanId = varPlanId));
    Set(varFinancialPlan, varRecord.PlanData);
    Set(varIsNew, false),
    // Or initialize new
    Set(varFinancialPlan, JSON({
        guidanceText: "Enter guidance here...",
        years: ["2024", "2025", "2026"],
        sections: [
            { name: "CAPEX", rows: [] },
            { name: "OPEX", rows: [] }
        ]
    }));
    Set(varIsNew, true)
)
```

#### PCF Control Properties

| Property | Value |
|----------|-------|
| Input Data | `varFinancialPlan` |
| Output Data | `varFinancialPlan` (set this so the variable updates when control changes) |

#### Save Button OnSelect

```powerapps
If(
    varIsNew,
    // Create new
    Patch(
        FinancialPlans,
        Defaults(FinancialPlans),
        {
            Title: txtTitle.Text,
            PlanData: varFinancialPlan,
            Status: "Draft",
            Created: Now(),
            Modified: Now()
        }
    );
    Notify("Plan created successfully!", NotificationType.Success);
    Navigate([@'Main Screen']),
    // Update existing
    Patch(
        FinancialPlans,
        LookUp(FinancialPlans, PlanId = varPlanId),
        {
            Title: txtTitle.Text,
            PlanData: varFinancialPlan,
            Modified: Now()
        }
    );
    Notify("Plan updated successfully!", NotificationType.Success)
)
```

### Step 5: Handling Excel Import

When users import an Excel file, the PCF automatically:
1. Parses the Excel data
2. Updates the internal state
3. Calls `notifyOutputChanged()`
4. Updates the Output Data property

Your `varFinancialPlan` variable will automatically receive the imported data (if you've bound Output Data to it).

### Data Format

The control expects/produces JSON in this format:

```json
{
    "guidanceText": "Guidance text here",
    "years": ["2024", "2025", "2026"],
    "sections": [
        {
            "name": "CAPEX",
            "rows": [
                {
                    "id": "abc123",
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

## Best Practices

### 1. Debounce Saves

If you want to auto-save, add a timer the control's `OutputData` property:

```powerapps
Set(varFinancialPlan, FinancialPlanningGrid1.OutputData);
Reset(tmrAutoSave)
```

Timer duration: 2-3 seconds
Timer OnTimerEnd: Save formula

### 2. Validate Before Save

In your Save button, validate minimum data:

```powerapps
If(
    Len(varFinancialPlan) < 50,
    Notify("Please add some data before saving", NotificationType.Error),
    // Save logic here
)
```

### 3. Error Handling

Wrap your save in error handling:

```powerapps
IfError(
    Patch(FinancialPlans, ...),
    Notify("Error saving: " & FirstError.Message, NotificationType.Error),
    Notify("Saved successfully!", NotificationType.Success)
)
```

### 4. Field Size Limits

Dataverse text fields have limits:
- Single Line Text: 4,000 characters
- Multiline Text: 1,048,576 characters

For large financial plans, use the "Multiple Lines of Text" column type.

### 5. Offline Support

JSON blob storage works well with offline mode since all data is in one field.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Control shows empty | Check `varFinancialPlan` is initialized in OnStart |
| Changes not saving | Ensure Output Data is bound to your variable |
| Excel not parsing | Check file format is .xlsx or .xls |
| JSON too long | Use Multiline Text field instead of Single Line |
| Control not appearing | Verify PCF was pushed/imported to environment |

## See Also

- [Model-Driven App Guide](MODEL-DRIVEN-APP-GUIDE.md) - For model-driven configuration
- [Dataverse Schema Recommendations](../DATAVERSE-SCHEMA.md) - Compare storage options
