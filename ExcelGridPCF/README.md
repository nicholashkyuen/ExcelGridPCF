# Financial Planning Grid PCF Component

A PowerApps Component Framework (PCF) control that provides an editable financial planning grid with Excel import support.

## Features

- 📊 Editable data grid for financial planning
- 📁 Excel file import functionality
- 🔄 Two-way data binding with Power Platform
- 📱 Responsive design
- ⚡ Built with React and TypeScript

## Quick Start

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm or yarn
- Visual Studio Code (recommended)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ExcelGridPCF

# Install dependencies
npm install
```

### Development

```bash
# Start development server with watch mode
npm start

# Build for production
npm run build

# Run linter
npm run lint

# Fix linting issues
npm run lint:fix
```

## Testing Locally

The PCF debug harness allows you to test the component without deploying:

```bash
npm run start
```

This opens a browser with a test harness where you can:
- View the component
- Test data binding
- See console logs

## Deployment

### Manual Deployment

1. **Build the component:**
   ```bash
   npm run build
   ```

2. **Create a solution:**
   ```bash
   pac solution init --publisher-name YourPublisher --publisher-prefix fpg
   cd Solution
   pac solution add-reference --path ..
   msbuild /t:restore
   msbuild
   ```

3. **Import to Power Platform:**
   - Go to [Power Apps Maker Portal](https://make.powerapps.com)
   - Solutions → Import
   - Upload the generated ZIP file

### Automated Deployment (PowerShell)

```powershell
# Run the deployment script
.\Deploy-To-PowerPlatform.ps1 -EnvironmentUrl "https://your-org.crm.dynamics.com"
```

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed instructions.

## Project Structure

```
ExcelGridPCF/
├── ExcelTableUploadControl/     # Main control folder
│   ├── ControlManifest.Input.xml   # Component manifest
│   ├── index.ts                    # Main control class
│   ├── components.tsx              # React components
│   ├── types.ts                    # TypeScript types
│   ├── ExcelParser.ts              # Excel parsing logic
│   ├── css/                        # Component styles
│   └── generated/                  # Auto-generated types
├── Solution/                    # Solution packaging
├── package.json                 # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
├── pcfconfig.json              # PCF build configuration
├── Code Review.pcfproj         # MSBuild project file
└── DEPLOYMENT_GUIDE.md         # Detailed deployment guide
```

## Properties

| Property | Type | Direction | Description |
|----------|------|-----------|-------------|
| `inputData` | Text | Input | JSON string with initial data |
| `outputData` | Text | Output | JSON string when data changes |

## Data Format

The component expects a JSON string with the following structure:

```json
{
  "headers": ["Year", "Revenue", "Expenses", "Profit"],
  "rows": [
    {"Year": 2024, "Revenue": 100000, "Expenses": 80000, "Profit": 20000},
    {"Year": 2025, "Revenue": 120000, "Expenses": 85000, "Profit": 35000}
  ]
}
```

## Usage in Power Apps

### Canvas Apps

1. Add the code component from the **Code components** menu
2. Bind `inputData` to a variable or data source
3. Handle `outputData` changes via the `OnChange` event

### Model-Driven Apps

1. Navigate to a form in your app
2. Add a SingleLine.Text field
3. In field properties, add the control
4. Map input/output properties to the field

## Documentation

- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) - Complete deployment instructions
- [CANVAS-APP-GUIDE.md](ExcelTableUploadControl/docs/CANVAS-APP-GUIDE.md) - Canvas app specific guide
- [MODEL-DRIVEN-APP-GUIDE.md](ExcelTableUploadControl/docs/MODEL-DRIVEN-APP-GUIDE.md) - Model-driven app guide
- [DATAVERSE-SCHEMA.md](ExcelTableUploadControl/docs/DATAVERSE-SCHEMA.md) - Data structure documentation

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Resources

- [PCF Documentation](https://docs.microsoft.com/en-us/powerapps/developer/component-framework/)
- [Power Platform CLI](https://docs.microsoft.com/en-us/powerapps/developer/data-platform/powerapps-cli)
- [PCF Gallery](https://pcf.gallery/)

## License

MIT © [Your Organization]

## Support

For support questions, please open an issue in the repository.
