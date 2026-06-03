# PCF Component Deployment Guide

## FinancialPlanningGrid Component

This guide covers building, testing, and deploying your PCF component to Power Platform.

---

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) (LTS version recommended)
- [Power Platform CLI](https://docs.microsoft.com/en-us/powerapps/developer/data-platform/powerapps-cli)
- Access to a Power Platform environment
- Visual Studio Code (recommended)

---

## 🔧 Build the Component

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Build the Component

```bash
# Development build with watch mode
npm run start

# Production build (for deployment)
npm run build
```

### Step 3: Refresh Type Definitions (if needed)

```bash
npm run refreshTypes
```

---

## 🧪 Testing Locally

### Option 1: Debug Harness (Recommended for Development)

The PCF debug harness allows you to test your component without deploying:

```bash
npm run start
```

This opens a local browser with a test harness where you can:
- See your component rendered
- Modify properties
- Test interactions
- View console logs

### Troubleshooting Local Testing

| Issue | Solution |
|-------|----------|
| Port already in use | Change port with `--port 8182` |
| Web API calls fail | Mock data in debug harness doesn't support WebAPI |
| Styles not loading | Check CSS path in manifest matches case |

---

## 📦 Package for Deployment

### Method 1: Using pac CLI (Recommended)

```bash
# Login to your environment
pac auth create --url https://your-env.crm.dynamics.com

# Create a solution project (first time only)
pac solution init --publisher-name YourPublisher --publisher-prefix yp

# Add your PCF component to the solution
pac solution add-reference --path .

# Build the solution
msbuild /t:restore
msbuild

# Pack the solution
pac solution pack --zipfile YourSolution.zip --folder SolutionFolder
```

### Method 2: Using VS Code Extension

1. Install "Power Platform Tools" VS Code extension
2. Open the PCF project folder in VS Code
3. Use the command palette: `Power Platform: Build and Deploy`

---

## 🚀 Import to Power Platform

### Step 1: Import as Unmanaged Solution

1. Navigate to [Power Apps Maker Portal](https://make.powerapps.com)
2. Go to **Solutions** → **Import**
3. Upload the `.zip` file created above
4. Follow the wizard and activate the component

### Step 2: Use in Canvas App

1. Create a new Canvas App
2. Go to **Insert** → **Get more components**
3. Find "Financial Planning Grid" under Code components
4. Add to your app
5. Configure the `inputData` and `outputData` properties

### Step 3: Use in Model-Driven App

1. Open your Model-Driven App in edit mode
2. Navigate to a form where you want the component
3. Add a field to hold the JSON data (SingleLine.Text)
4. In the field properties, choose **Controls** tab
5. Add the "Financial Planning Grid" control
6. Map `inputData` and `outputData` properties to your field

---

## 🔌 Component Configuration

### Properties

| Property | Type | Direction | Description |
|----------|------|-----------|-------------|
| `inputData` | SingleLine.Text | Input | JSON string with initial data |
| `outputData` | SingleLine.Text | Output | JSON string when data changes |

### Sample Data Format (JSON)

```json
{
  "headers": ["Year", "Revenue", "Expenses", "Profit"],
  "rows": [
    {"Year": 2024, "Revenue": 100000, "Expenses": 80000, "Profit": 20000},
    {"Year": 2025, "Revenue": 120000, "Expenses": 85000, "Profit": 35000}
  ]
}
```

---

## 🔄 Update Process

1. Make changes to your code
2. Increment version in `ControlManifest.Input.xml`
3. Rebuild: `npm run build`
4. Import new version as managed/unmanaged solution

---

## 📋 Pre-Deployment Checklist

- [ ] Component builds without errors
- [ ] Tested in debug harness
- [ ] Version number incremented
- [ ] All dependencies included in package.json
- [ ] CSS file properly referenced in manifest
- [ ] README/documentation updated

---

## 🐛 Common Issues

| Error | Cause | Fix |
|-------|-------|-----|
| "Control not appearing" | Manifest namespace mismatch | Verify namespace matches publisher prefix |
| "Module not found" | Missing npm install | Run `npm install` |
| "Cannot find name 'React'" | Missing types | Add `@types/react` to devDependencies |
| "WebAPI access denied" | Missing security role | Grant WebAPI permissions in security roles |

---

## 📚 Additional Resources

- [PCF Documentation](https://docs.microsoft.com/en-us/powerapps/developer/component-framework/)
- [PCF Gallery](https://pcf.gallery/)
- [Power Platform CLI](https://docs.microsoft.com/en-us/powerapps/developer/data-platform/powerapps-cli)
- [Sample Components](https://github.com/microsoft/PowerApps-Samples/tree/master/component-framework)
