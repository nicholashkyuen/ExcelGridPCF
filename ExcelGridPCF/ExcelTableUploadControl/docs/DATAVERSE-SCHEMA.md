# Dataverse Storage Options Comparison

This document compares the two primary approaches for storing financial planning data in Dataverse and provides recommendations for different scenarios.

## Quick Recommendation

| App Type | Recommended Approach |
|----------|---------------------|
| **Canvas Apps** | Option B: JSON Blob Storage |
| **Model-Driven Apps** | Option B: JSON Blob Storage |
| **Mixed Usage (Canvas + Model-Driven)** | Option B: JSON Blob Storage |
| **Heavy Reporting Needs** | Option A: Normalized Schema |
| **Multi-User Concurrent Editing** | Option A: Normalized Schema |

---

## Option A: Normalized Dataverse Schema

### Schema Design

```
┌─────────────────────────────────────────────────────────────┐
│  Financial Plan (Parent Table)                              │
│  ─────────────────────────────                              │
│  • Financial Plan ID (PK)                                    │
│  • Name                                                      │
│  • Status (Draft/Active/Approved)                           │
│  • Created On                                                │
│  • Modified On                                               │
│                                                              │
│  ├──► Financial Section (1:N)                              │
│  │   ─────────────────────────                              │
│  │   • Section ID (PK)                                       │
│  │   • Financial Plan ID (FK)                               │
│  │   • Section Name (CAPEX/OPEX/etc)                        │
│  │   • Sequence                                               │
│  │   • Created On                                           │
│  │                                                           │
│  │   ├──► Financial Row (1:N)                                │
│  │   │   ─────────────────────                               │
│  │   │   • Row ID (PK)                                        │
│  │   │   • Section ID (FK)                                    │
│  │   │   • Item Name                                          │
│  │   │   • Scope                                              │
│  │   │   • Currency                                           │
│  │   │   • Created On                                        │
│  │   │                                                        │
│  │   │   ├──► Row Year Value (1:N)                           │
│  │   │   │   ────────────────────                            │
│  │   │   │   • Value ID (PK)                                  │
│  │   │   │   • Row ID (FK)                                    │
│  │   │   │   • Year (e.g., "2024")                           │
│  │   │   │   • Value                                          │
│  └───│───│───│───│───│───│───│───│───│───│───│───│───│───│──│
       │   │   │   │   │   │   │   │   │   │   │   │   │   │   │
       │   │   │   │   │   │   │   │   │   │   │   │   │   │   │
  Year Label (Separate Table - Optional)                        │
  ──────────────────────────────────────                        │
  • Label ID                                                   │
  • Financial Plan ID (FK)                                      │
  • Year Index (0, 1, 2, ...)                                  │
  • Display Value ("2024", "FY24")                             │
```

### Sample Data

**Financial Plan Table:**
| Plan ID | Name | Status |
|---------|------|--------|
| GUID-1 | Q1 2024 Budget | Active |

**Financial Section Table:**
| Section ID | Plan ID | Name | Sequence |
|------------|---------|------|----------|
| GUID-A | GUID-1 | CAPEX | 1 |
| GUID-B | GUID-1 | OPEX | 2 |

**Financial Row Table:**
| Row ID | Section ID | Item Name | Scope | Currency |
|--------|------------|-----------|-------|----------|
| GUID-X | GUID-A | Infrastructure | Core | HKD |
| GUID-Y | GUID-A | Software | Core | USD |

**Row Year Value Table:**
| Value ID | Row ID | Year | Value |
|----------|--------|------|-------|
| GUID-V1 | GUID-X | 2024 | 1000 |
| GUID-V2 | GUID-X | 2025 | 2000 |
| GUID-V3 | GUID-Y | 2024 | 5000 |

### Advantages

| Advantage | Description |
|-----------|-------------|
| **Queryable** | Can use Advanced Find, create views, filters |
| **Subgrids** | Can show related sections/rows as subgrids |
| **Security** | Row-level security per section/row |
| **Auditing** | Granular audit trail per record |
| **Reporting** | Works with Power BI Dataverse connector |
| **Data Integrity** | Relationships enforce referential integrity |
| **Concurrency** | Handles concurrent edits better |

### Disadvantages

| Disadvantage | Description |
|--------------|-------------|
| **Complexity** | 4+ tables, multiple relationships |
| **Performance** | Many API calls to load/save |
| **PCF Complexity** | Must manage related record CRUD in control |
| **Import/Export** | Harder to export/import entire plans |
| **Backup** | Multiple records to back up/restore |
| **Learning Curve** | Steeper for developers |

### Implementation Complexity

**High** - The PCF control must:
1. Load parent record
2. Fetch related sections with FetchXML
3. Fetch related rows for each section
4. Fetch year values for each row
5. Build internal JSON structure for UI
6. On save: Calculate diffs
7. Create/update/delete related records
8. Handle errors and rollback

**Code Complexity:** ~5x more code than JSON blob approach

---

## Option B: JSON Blob Storage

### Schema Design

```
┌─────────────────────────────────────────────────────────────┐
│  Financial Plan (Single Table)                              │
│  ─────────────────────────────                              │
│  • Financial Plan ID (PK)                                    │
│  • Name                                                      │
│  • Status                                                    │
│  • Plan Data (Multiple Lines of Text) ◄── Entire JSON       │
│  • Created On                                                │
│  • Modified On                                               │
└─────────────────────────────────────────────────────────────┘
```

### Sample Data

**Financial Plan Table:**
| Plan ID | Name | Status | Plan Data (JSON) |
|---------|------|--------|------------------|
| GUID-1 | Q1 2024 | Active | `{ "years": ["2024", "2025"], "sections": [...] }` |

### JSON Structure

```json
{
    "guidanceText": "Where contracts with 3rd party vendors > 3 years...",
    "years": ["2024", "2025", "2026", "2027"],
    "sections": [
        {
            "name": "CAPEX",
            "rows": [
                {
                    "id": "abc123",
                    "itemName": "Infrastructure",
                    "scope": "Core platform",
                    "currency": "HKD",
                    "values": [1000, 2000, 3000, 4000]
                }
            ]
        }
    ]
}
```

### Advantages

| Advantage | Description |
|-----------|-------------|
| **Simplicity** | Single table, single save operation |
| **Performance** | One API call to load/save |
| **PCF Simplicity** | Control just serializes/deserializes JSON |
| **Backup/Restore** | Easy to export/import entire plan |
| **A/B Testing** | Easy to compare plan versions |
| **Offline** | Works well with Dataverse offline |
| **Development Speed** | Faster to implement and iterate |

### Disadvantages

| Disadvantage | Mitigation |
|--------------|------------|
| **Not Queryable** | Cannot filter plans by line item value |
| **No Subgrids** | Cannot show sections as subgrids |
| **Field Security** | Entire plan has same security level |
| **Size Limit** | Max 1MB per field (large for financial plans) |
| **Reporting** | Requires Power BI to parse JSON |
| **Concurrent Edits** | Last-write-wins (no conflict detection) |

### Implementation Complexity

**Low** - The PCF control:
1. Load JSON from field
2. Deserialize to internal state
3. Render UI
4. On change: Serialize to JSON
5. Output JSON string

**Code Complexity:** Simple - just JSON.parse() and JSON.stringify()

---

## Hybrid Approach

For scenarios needing both simplicity and some reporting:

```
┌─────────────────────────────────────────────────────────────┐
│  Financial Plan                                             │
│  ───────────────────────────────────────────────────────  │
│  • Plan Data (JSON blob - main storage)                    │
│  • Total CAPEX (Currency - calculated from JSON)            │
│  • Total OPEX (Currency - calculated from JSON)             │
│  • Total Amount (Currency - calculated from JSON)          │
│  • Row Count (Number - calculated from JSON)                │
└─────────────────────────────────────────────────────────────┘
```

This approach uses JSON for the detailed data but extracts summary values into separate fields for:
- Views and filtering
- Reporting
- Dashboards

### Implementation

Use Business Rules or Power Automate flow to parse JSON and update summary fields when the plan changes.

---

## Detailed Comparison

| Criteria | Option A: Normalized | Option B: JSON Blob |
|----------|---------------------|---------------------|
| **Development Time** | 2-3 weeks | 2-3 days |
| **Table Count** | 4+ tables | 1 table |
| **Relationships** | 3+ relationships | 0 relationships |
| **API Calls (Load)** | N+ (one per related record) | 1 |
| **API Calls (Save)** | N+ (CRUD per changed record) | 1 |
| **Code Lines (PCF)** | ~2000 | ~500 |
| **Power BI Friendly** | Yes (native) | Requires JSON parsing |
| **Advanced Find** | Works well | Doesn't work on nested data |
| **Subgrids** | Supported | Not supported |
| **Field Security** | Granular | All-or-nothing |
| **Data Size** | No practical limit | 1MB per JSON field |
| **Import/Export** | Complex | Simple |
| **Undo Capability** | Per-record | Per-version |
| **Offline Sync** | Many records to sync | One record |
| **Concurrent Edit** | Better handling | Last-write-wins |

---

## Use Case Recommendations

### Use JSON Blob When:

✅ Building a POC or MVP
✅ Need to launch quickly
✅ Financial plans are < 1000 rows
✅ Simple reporting needs (total only)
✅ Canvas app exclusive
✅ Model-driven app with simple views
✅ Users edit plans one at a time
✅ Need to export/import entire plans frequently

### Use Normalized Schema When:

✅ Complex reporting on line items required
✅ Need Advanced Find on individual values
✅ Multiple users edit different sections simultaneously
✅ Row-level security by section
✅ Financial plans have 10,000+ rows
✅ Integration with other systems at row level
✅ Need historical trending by line item
✅ Compliance requires granular audit trails

---

## Migration Considerations

### JSON → Normalized

**Difficulty:** High  
**Approach:**
1. Create new normalized tables
2. Write migration script to parse JSON
3. Create related records
4. Remove JSON field (or keep for backup)

### Normalized → JSON

**Difficulty:** Medium  
**Approach:**
1. Add JSON field to parent table
2. Write query to serialize existing records
3. Update parent records with JSON
4. Archive related records
5. Remove related tables (optional)

---

## Power BI Reporting

### With JSON Blob

```powerquery
let
    Source = Dataverse.Tables("Financial Plans"),
    ParseJson = Table.AddColumn(Source, "Parsed", each Json.Document([PlanData])),
    ExpandSections = Table.ExpandRecordColumn(ParseJson, "Parsed", {"sections"}, {"sections"}),
    ExpandToRows = Table.ExpandListColumn(ExpandSections, "sections"),
    // Continue expanding nested JSON...
in
    ExpandToRows
```

### With Normalized Schema

```powerquery
let
    Source = Dataverse.Tables("Row Year Values"),
    JoinRows = Table.NestedJoin(Source, {"Row ID"}, FinancialRows, {"Row ID"}, "Row", JoinKind.LeftOuter),
    JoinSections = Table.NestedJoin(JoinRows, {"Section ID"}, FinancialSections, {"Section ID"}, "Section", JoinKind.LeftOuter),
    JoinPlans = Table.NestedJoin(JoinSections, {"Financial Plan ID"}, FinancialPlans, {"Financial Plan ID"}, "Plan", JoinKind.LeftOuter)
in
    JoinPlans
```

**Performance:** Normalized schema is significantly faster for large reports.

---

## Final Recommendation

**Start with JSON Blob Storage** for most scenarios because:

1. Faster time-to-market
2. Simpler PCF implementation
3. Easier to maintain
4. Sufficient for most financial planning use cases

**Migrate to Normalized Schema** only when:

1. Proven need for complex reporting materializes
2. Concurrent editing conflicts become problematic
3. Row-level security requirements emerge

JSON blobs can hold substantial data (10,000+ rows in < 1MB), so the normalized schema is only necessary for specialized requirements.

## See Also

- [Canvas App Guide](CANVAS-APP-GUIDE.md) - JSON blob implementation in canvas apps
- [Model-Driven App Guide](MODEL-DRIVEN-APP-GUIDE.md) - JSON blob implementation in model-driven apps
