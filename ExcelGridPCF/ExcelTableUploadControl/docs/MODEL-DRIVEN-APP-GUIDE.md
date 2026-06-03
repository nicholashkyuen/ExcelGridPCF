# Model-Driven App Configuration Guide

This guide explains how to use the Financial Planning Grid PCF control in Model-Driven Apps.

## Overview

In model-driven apps, the PCF control is bound to a field on a form. The control:
- Reads the field value via the **Input Data** property
- Writes changes back to the field via the **Output Data** property
- Triggers form dirty state when data changes

## Prerequisites

1. PCF control imported via solution
2. A Dataverse table with a text column to store JSON
3. Form customization access in model-driven app designer

## Dataverse Table Schema

### Recommended: JSON Blob Storage

For model-driven apps, we recommend storing the entire financial plan as JSON in a single text field.

**Primary Table: Financial Plan**

| Column | Type | Purpose |
|--------|------|---------|
| Financial Plan Name | Single Line Text | Identifier |
| Plan Data | Multiple Lines of Text | Stores JSON (main control data) |
| Status | Choice | Draft / Active / Approved |
| Created On | Date | Audit |
| Modified On | Date | Audit |

**Advantages:**
- One table/save operation
- Works well with model-driven form lifecycle
- Easy backup/restore of entire plan
- Simple to query and display in views

**Disadvantages:**
- Cannot filter/query individual line items
- Cannot create subgrids for rows
- No relational integrity

### Alternative: Normalized Schema (Advanced)

If you need reporting on individual rows:

**Tables:**
1. `Financial Plan` (parent)
2. `Plan Section` (child: Plan 1:N Section)
3. `Plan Row` (child: Section 1:N Row)
4. `Row Value` (child: Row 1:N YearValue)

**Advantages:**
- Full Dataverse relationship support
- Queryable views and subgrids
- Advanced Find works on line items
- Role-based security per row

**Disadvantages:**
- Complex PCF control (needs to manage related records)
- Multiple save operations required
- More difficult to import/export entire plans
- Requires server-side logic for CRUD operations

## Model-Driven App Configuration

### Step 1: Configure the Table Form

1. Open your solution in Power Apps
2. Go to your table (e.g., "Financial Plan")
3. Select **Forms** → **Main**
4. Click **Edit**

### Step 2: Add the PCF Control to a Field

**Method A: Replace a text field** (Recommended)

1. Add a **Multiple Lines of Text** column called "Plan Data"
2. Drag "Plan Data" field onto the form
3. Select the field
4. In the Properties pane, click **Components** → **Add Component**
5. Select **Financial Planning Grid** from code components
6. Configure the component:
   - Input Data: Bind to `crxxx_PlanData` (your field)
   - Output Data: Bind to `crxxx_PlanData` (same field)

**Method B: Use a separate section**

1. Add a new **Section** to your form
2. Add a **Single Line Text** or **Multiple Lines of Text** field
3. Configure the PCF control on that field
4. Set the section layout to single column

### Step 3: Control Behavior Settings

In the component properties dialog:

| Setting | Recommendation |
|---------|----------------|
| **Input Data** | `crxxx_PlanData` (the JSON field) |
| **Output Data** | `crxxx_PlanData` (same field) |
| **Visible** | Check "Show Component on Form" |

### Step 4: Form Events

**No custom JavaScript required** - the PCF control handles:
- Loading data from the field
- Saving data back to the field
- Triggering form dirty state

### Form XML Configuration (Advanced)

If you need to manually edit the form XML:

```xml
<control id="crxxx_plandata" classid="{F9A8A302-114E-11DA-A97B-001D60E5A7A5}"
         datafieldname="crxxx_plandata" disabled="false"
         uniqueid="{GUID}">
    <parameters>
        <InputData type="SingleLine.Text">crxxx_plandata</InputData>
        <OutputData type="SingleLine.Text">crxxx_plandata</OutputData>
    </parameters>
</control>
```

## Field Security

### JSON Blob Approach

The entire JSON is stored in one field. Field-level security applies to the entire plan.

If different users should see different sections, consider:
- Separate JSON fields per section
- Custom security logic in PCF

### Permissions

Users need:
- **Read** permission on the table to load data
- **Write** permission on the table and field to save changes

## Business Rules

Business rules that affect the form will work normally:
- Show/hide sections based on status
- Lock the field when status is "Approved"
- Clear field values on certain conditions

## JavaScript Web Resources

If you need to interact with the PCF from form scripts:

```javascript
// Access the PCF control
var control = formContext.getControl("crxxx_plandata");

// Get current value (the JSON string)
var jsonData = control.getAttribute().getValue();

// Set value (triggers PCF updateView)
control.getAttribute().setValue(JSON.stringify(newData));

// Check if control has unsaved changes
var isDirty = control.getAttribute().getIsDirty();

// Register change handler
control.getAttribute().addOnChange(function(context) {
    var newValue = context.getEventSource().getValue();
    // Handle change
});
```

## Automatic Saving

By default, model-driven apps auto-save forms. When users edit data in the PCF:

1. User edits a cell
2. PCF calls `notifyOutputChanged()`
3. Form dirty state = true
4. Auto-save triggers (after 30 seconds or on navigation)
5. Platform calls `getOutputs()` to get JSON
6. JSON is saved to the bound field

**To disable auto-save** and require manual save:

1. Form Settings → Disable Auto-Save
2. Add a custom Save button
3. Or use form script: `formContext.data.entity.save()`

## Excel Import Integration

When users import an Excel file:

1. The PCF parses the file client-side
2. Control state updates immediately
3. `notifyOutputChanged()` triggers
4. Form becomes dirty
5. User must save the record to persist changes

Users should explicitly click the **Save** button after importing.

## View Configuration

In views, the PCF control will **not render** - it only renders on forms.

To display plan data in views:

### Option A: Calculated Columns

Create calculated columns for summary data:

```
Formula: Left(crxxx_plandata, 100) & "..."
```

### Option B: Custom View Component

Create a custom view using:
- Power Apps Component Framework custom grid (advanced)
- Canvas app embedded in model-driven (iframe)
- FetchXML + JavaScript custom control

## Monitoring

### Form Performance

Large JSON files (>100KB) can impact form load time. Monitor:
- Browser console for "PCF control load" timing
- Network tab for API calls

### Audit History

Dataverse auditing tracks field changes. To see plan history:

1. Enable auditing on the table
2. Enable auditing on "Plan Data" field
3. View via **Related** → **Audit History**

Note: Audit shows the raw JSON change, not user-friendly differences.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Control doesn't appear | Check field is on form and PCF component is added |
| Data not loading | Verify Input Data binding points to correct field |
| Changes not saving | Verify Output Data binding points to correct field |
| "Field is read-only" | Check field security and form field properties |
| Control shows empty JSON | Field value may be empty; PCF creates default structure |
| Form saves but data lost | Check field type can hold the JSON length (use Multiple Lines of Text) |
| Excel import hangs | Check browser console for SheetJS errors |

## Deployment Checklist

Before deploying to Production:

- [ ] PCF control imported via managed solution
- [ ] Table and columns created
- [ ] Field security configured
- [ ] Form customized with PCF component
- [ ] Business process flow updated (if applicable)
- [ ] Mobile offline profile configured (if needed)
- [ ] User training on Excel import workflow

## See Also

- [Canvas App Guide](CANVAS-APP-GUIDE.md) - For canvas app configuration
- [Dataverse Schema Recommendations](../DATAVERSE-SCHEMA.md) - Compare storage approaches
