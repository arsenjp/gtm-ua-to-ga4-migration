# GTM UA to GA4 Migration Tool

🚀 **Streamline your Google Tag Manager migration from Universal Analytics to Google Analytics 4**

This tool automates the conversion of Universal Analytics (UA) tags to Google Analytics 4 (GA4) tags, making your analytics migration faster and more reliable.

## ✨ Features

- **Automated Conversion**: Converts UA tags to GA4 format with proper parameter mapping
- **Selective Migration**: Choose which tags to migrate using CSV configuration
- **Comprehensive Validation**: Built-in validation for input files and configuration
- **Detailed Logging**: Track the migration process with comprehensive logging
- **Error Handling**: Robust error handling with clear error messages
- **Clean Output**: Generates GTM-ready JSON files for import

## 📋 Prerequisites

- **Node.js** (version 14 or higher)
- **npm** (comes with Node.js)
- Access to your **Google Tag Manager account**
- **GTM container export** with UA tags
- **GA4 property** measurement ID

## 🚀 Quick Start

### 1. Installation

Clone or download this project, then install dependencies:

```bash
npm install
```

### 2. Configuration

Copy the environment example file and configure your settings:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
ACCOUNT_ID=your_gtm_account_id
CONTAINER_ID=your_gtm_container_id
GA4_MEASUREMENT_ID=G-XXXXXXXXXX
LOG_LEVEL=info
```

### 3. Prepare Input Files

**Quick setup (recommended):**
```bash
npm run setup
```

**Manual setup:**
```bash
# Copy templates to create your data files
cp examples/data.csv.example data.csv
cp examples/input.json.example input.json
cp env.example .env
```

Then customize with your actual data:
- **`data.csv`** - Your tag configuration and GA4 event names
- **`input.json`** - Export from your GTM container (Admin → Export Container)

### 4. Validate Setup

Run the validation script to check your configuration:

```bash
npm run validate
```

### 5. Run Migration

Execute the migration:

```bash
npm start
```

The converted tags will be saved to `output.json`.

## 📁 Project Structure

```
gtm-migration/
├── src/
│   ├── converters/
│   │   └── ua-to-ga4.js          # Main conversion logic
│   ├── utils/
│   │   ├── config.js             # Configuration management
│   │   ├── file-reader.js        # File I/O operations
│   │   └── logger.js             # Logging utility
│   ├── index.js                  # Main entry point
│   └── validate-inputs.js        # Input validation script
├── examples/
│   ├── data.csv.example          # Template for tag configuration
│   ├── input.json.example        # Template for GTM container structure
│   └── README.md                 # Instructions for preparing data files
├── data.csv                      # Your tag configuration (create from template)
├── input.json                    # Your GTM container export (create from template)
├── env.example                   # Environment configuration template  
├── package.json                  # Project configuration
└── README.md                     # This file
```

## 📊 Input Files

### data.csv Format

The CSV file controls which tags to migrate:

| Column | Description | Required |
|--------|-------------|----------|
| `tagId` | GTM Tag ID | Yes |
| `name` | Tag name | No |
| `migrate_to_ga4` | Set to `TRUE` to migrate | Yes |
| `event_name` | GA4 event name | Yes (if migrating) |

**Note:** Paused tags are automatically excluded based on the GTM container's `paused` property - no need to specify this in the CSV.

### input.json Format

Export your GTM container in JSON format. The file should contain:
- `containerVersion.tag[]` - All tags
- `containerVersion.trigger[]` - All triggers  
- `containerVersion.variable[]` - All variables

## 🔄 How Conversion Works

### Basic Concept
UA tags → GA4 tags with proper event names and parameter mapping

### Example Transformation

**Before (UA Tag):**
```javascript
{
  "name": "Button Click Tracking",
  "type": "ua",
  "tagId": "9",
  "trackType": "TRACK_EVENT",
  "eventCategory": "Click",
  "eventAction": "{{element url}}",
  "eventLabel": "{{element text}}",
  "firingTriggerId": ["24"]
}
```

**After (GA4 Tag):**
```javascript
{
  "name": "GA4_Button Click Tracking",
  "type": "gaawe",
  "tagId": "100",
  "parameter": [
    {
      "key": "eventName",
      "value": "button_click"         // From CSV mapping
    },
    {
      "key": "measurementIdOverride",
      "value": "G-XXXXXXXXXX"        // Your GA4 measurement ID
    },
    {
      "key": "eventSettingsTable",   // GA4 parameter structure
      "type": "LIST",
      "list": [
        {
          "type": "MAP",
          "map": [
            {"key": "parameter", "value": "category"},
            {"key": "parameterValue", "value": "Click"}
          ]
        },
        {
          "type": "MAP", 
          "map": [
            {"key": "parameter", "value": "action"},
            {"key": "parameterValue", "value": "{{element url}}"}  // GTM variables preserved
          ]
        },
        {
          "type": "MAP",
          "map": [
            {"key": "parameter", "value": "label"},
            {"key": "parameterValue", "value": "{{element text}}"}  // GTM variables preserved
          ]
        }
      ]
    }
  ],
  "firingTriggerId": ["24"]          // Triggers preserved
}
```

### What Gets Converted
- ✅ **Event tracking** → GA4 events with custom parameters
- ✅ **Pageviews** → GA4 page_view events  
- ✅ **Custom dimensions** → GA4 custom parameters
- ✅ **GTM variables** → Preserved exactly (`{{variable}}`)
- ✅ **Triggers** → Same firing conditions
- ✅ **Transaction data** → GA4 e-commerce parameters

### What Gets Preserved
- 🔗 All trigger conditions
- 📊 All GTM variables and references
- 🎯 Tag firing options and settings
- 📁 Container structure (folders, variables, triggers)

### Smart Features
- **Safe ID generation** → New tags get IDs after highest existing ID + buffer
- **Type filtering** → Only converts UA tags, skips others (HTML, AdWords, etc.)
- **Error handling** → Failed conversions don't break the entire process
- **Parameter mapping** → `eventCategory` → `category`, `fieldsToSet` → snake_case

## 🎯 Usage Examples

### Basic Migration

```bash
# Run with default settings
npm start
```

### Validation Only

```bash
# Check configuration and files
npm run validate
```

### Debug Mode

```bash
# Run with debug logging
LOG_LEVEL=debug npm start
```

### Development Mode

```bash
# Run with Node.js inspector
npm run dev
```

## ⚙️ Configuration Options

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `ACCOUNT_ID` | GTM Account ID | - | Yes |
| `CONTAINER_ID` | GTM Container ID | - | Yes |
| `GA4_MEASUREMENT_ID` | GA4 Measurement ID | - | Yes |
| `LOG_LEVEL` | Logging level | `info` | No |

### Log Levels

- `error` - Only errors
- `warn` - Warnings and errors
- `info` - General information (default)
- `debug` - Detailed debugging information

## 🔍 Output

The tool generates `output.json` containing:

- **Converted GA4 tags** with proper event names and parameters
- **All triggers** from the original container
- **All variables** from the original container
- **All folders** from the original container
- **Built-in variables** from the original container

The output is ready to import into your GA4 GTM container.

## 🛠️ Troubleshooting

### Common Issues

**❌ Missing environment variables**
```
Solution: Create .env file with required configuration
```

**❌ CSV file not found**
```
Solution: Ensure data.csv is in the project root directory
```

**❌ Invalid GTM container format**
```
Solution: Export your GTM container in JSON format
```

**❌ No UA tags found**
```
Solution: Verify your container has Universal Analytics tags
```

### Getting Help

1. **Run validation**: `npm run validate`
2. **Check logs**: Use `LOG_LEVEL=debug npm start`
3. **Verify files**: Ensure `data.csv` and `input.json` exist
4. **Check format**: Validate your GTM export format

## 🧪 Development

### Running Tests

```bash
# Validate inputs
npm run validate

# Run with debug output
LOG_LEVEL=debug npm start
```

### Code Structure

The codebase follows these principles:
- **Modular design** - Each component has a single responsibility
- **Error handling** - Comprehensive error catching and reporting
- **Logging** - Detailed logging for debugging and monitoring
- **Validation** - Input validation before processing

## 📈 Migration Process

1. **Read Configuration** - Load environment variables and settings
2. **Validate Inputs** - Check files and configuration
3. **Parse Files** - Read CSV and GTM container data
4. **Filter Tags** - Select UA tags marked for migration
5. **Convert Tags** - Transform UA tags to GA4 format
6. **Generate Output** - Create complete GTM container
7. **Save Results** - Write output.json file

