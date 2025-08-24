#!/usr/bin/env node

/**
 * GTM UA to GA4 Migration Tool
 * Converts Universal Analytics tags to Google Analytics 4 tags
 */

const Config = require('./utils/config');
const FileReader = require('./utils/file-reader');
const UAToGA4Converter = require('./converters/ua-to-ga4');
const logger = require('./utils/logger');

/**
 * Main application class
 */
class GTMMigrationTool {
  constructor() {
    this.config = null;
    this.converter = null;
  }

  /**
   * Initialize the migration tool
   */
  async initialize() {
    try {
      logger.info('Initializing GTM Migration Tool');
      
      // Load and validate configuration
      this.config = new Config();
      this.config.validateInputFiles();
      
      // Initialize converter
      this.converter = new UAToGA4Converter(this.config.getConfig());
      
      logger.success('Initialization complete');
    } catch (error) {
      logger.error('Initialization failed:', error.message);
      throw error;
    }
  }

  /**
   * Run the migration process
   */
  async migrate() {
    try {
      await this.initialize();
      
      const config = this.config.getConfig();
      
      // Read input files
      logger.info('Reading input files...');
      const [csvData, gtmData] = await Promise.all([
        FileReader.readCSV(config.csvFile),
        Promise.resolve(FileReader.readJSON(config.inputJson))
      ]);

      // Validate input data
      this.validateInputData(csvData, gtmData);

      // Convert tags
      logger.info('Converting UA tags to GA4...');
      const outputContainer = this.converter.convert(csvData, gtmData);

      // Write output
      logger.info('Writing output file...');
      FileReader.writeJSON(config.outputJson, outputContainer);

      // Display final statistics
      this.displayResults(outputContainer);
      
      logger.success('Migration completed successfully!');

    } catch (error) {
      logger.error('Migration failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Validate input data
   * @param {Array} csvData - CSV configuration data
   * @param {Object} gtmData - GTM container data
   */
  validateInputData(csvData, gtmData) {
    if (!Array.isArray(csvData) || csvData.length === 0) {
      throw new Error('CSV data is empty or invalid');
    }

    if (!gtmData.containerVersion) {
      throw new Error('Invalid GTM container format');
    }

    const requiredCsvColumns = ['tagId', 'migrate_to_ga4', 'event_name'];
    const csvColumns = Object.keys(csvData[0] || {});
    const missingColumns = requiredCsvColumns.filter(col => !csvColumns.includes(col));
    
    if (missingColumns.length > 0) {
      throw new Error(`CSV missing required columns: ${missingColumns.join(', ')}`);
    }

    logger.success('Input data validation passed');
  }

  /**
   * Display final migration results
   * @param {Object} outputContainer - Final output container
   */
  displayResults(outputContainer) {
    const stats = {
      'Converted Tags': outputContainer.containerVersion.tag.length,
      'Total Triggers': outputContainer.containerVersion.trigger.length,
      'Total Variables': outputContainer.containerVersion.variable.length,
      'Total Built-in Variables': outputContainer.containerVersion.builtInVariable.length,
      'Total Folders': outputContainer.containerVersion.folder.length
    };

    logger.stats('Migration Results', stats);
    
    console.log('\n' + '='.repeat(50));
    console.log('🎉 MIGRATION COMPLETE!');
    console.log('='.repeat(50));
    console.log(`✅ Output saved to: output.json`);
    console.log(`📊 Converted ${stats['Converted Tags']} UA tags to GA4`);
    console.log(`📁 Ready to import into your GA4 container`);
    console.log('='.repeat(50) + '\n');
  }
}

/**
 * CLI interface
 */
async function main() {
  const tool = new GTMMigrationTool();
  
  // Handle command line arguments
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    displayHelp();
    return;
  }

  if (args.includes('--version') || args.includes('-v')) {
    console.log(require('../package.json').version);
    return;
  }

  await tool.migrate();
}

/**
 * Display help information
 */
function displayHelp() {
  console.log(`
GTM UA to GA4 Migration Tool

USAGE:
  npm start              Run the migration
  npm run migrate        Run the migration
  node src/index.js      Run the migration directly

OPTIONS:
  --help, -h            Show this help message
  --version, -v         Show version

ENVIRONMENT VARIABLES:
  ACCOUNT_ID            Your GTM Account ID
  CONTAINER_ID          Your GTM Container ID  
  GA4_MEASUREMENT_ID    Your GA4 Measurement ID
  LOG_LEVEL             Logging level (error|warn|info|debug)

INPUT FILES:
  data.csv              Tag configuration and mapping
  input.json            Exported GTM container with UA tags

OUTPUT:
  output.json           GTM container ready for GA4 import

For more information, see README.md
  `);
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    logger.error('Unexpected error:', error.message);
    process.exit(1);
  });
}

module.exports = GTMMigrationTool;
