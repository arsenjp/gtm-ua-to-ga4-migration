#!/usr/bin/env node

/**
 * Input validation script for GTM Migration Tool
 * Validates environment configuration and input files
 */

const fs = require('fs');
const path = require('path');
const Config = require('./utils/config');
const FileReader = require('./utils/file-reader');
const logger = require('./utils/logger');

/**
 * Validation checks
 */
class InputValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
  }

  /**
   * Run all validation checks
   */
  async validate() {
    console.log('🔍 GTM Migration Tool - Input Validation');
    console.log('=' .repeat(50));

    try {
      // Check environment configuration
      this.checkEnvironmentConfig();
      
      // Check input files
      await this.checkInputFiles();
      
      // Check CSV structure
      await this.checkCSVStructure();
      
      // Check GTM container structure
      await this.checkGTMStructure();
      
      this.displayResults();
      
    } catch (error) {
      logger.error('Validation failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Check environment configuration
   */
  checkEnvironmentConfig() {
    logger.info('Checking environment configuration...');
    
    try {
      const config = new Config();
      const configData = config.getConfig();
      
      // Check required environment variables
      const requiredVars = ['accountId', 'containerId', 'ga4MeasurementId'];
      const missingVars = requiredVars.filter(key => !configData[key]);
      
      if (missingVars.length > 0) {
        this.errors.push(`Missing environment variables: ${missingVars.join(', ')}`);
      } else {
        logger.success('Environment configuration is valid');
      }
      
      // Validate format of GA4 Measurement ID
      if (configData.ga4MeasurementId && !configData.ga4MeasurementId.startsWith('G-')) {
        this.warnings.push('GA4 Measurement ID should start with "G-"');
      }
      
    } catch (error) {
      this.errors.push(`Environment configuration error: ${error.message}`);
    }
  }

  /**
   * Check if input files exist and are readable
   */
  async checkInputFiles() {
    logger.info('Checking input files...');
    
    const files = ['data.csv', 'input.json'];
    
    files.forEach(filename => {
      const filepath = path.join(process.cwd(), filename);
      
      if (!fs.existsSync(filepath)) {
        this.errors.push(`Missing required file: ${filename}`);
      } else {
        try {
          fs.accessSync(filepath, fs.constants.R_OK);
          logger.success(`File exists and readable: ${filename}`);
        } catch (error) {
          this.errors.push(`Cannot read file: ${filename}`);
        }
      }
    });
  }

  /**
   * Check CSV file structure and content
   */
  async checkCSVStructure() {
    logger.info('Checking CSV structure...');
    
    try {
      const csvPath = path.join(process.cwd(), 'data.csv');
      if (!fs.existsSync(csvPath)) return;
      
      const csvData = await FileReader.readCSV(csvPath);
      
      // Check required columns
      const requiredColumns = [
        'tagId',
        'migrate_to_ga4',
        'event_name'
      ];
      
      if (csvData.length === 0) {
        this.errors.push('CSV file is empty');
        return;
      }
      
      const columns = Object.keys(csvData[0]);
      const missingColumns = requiredColumns.filter(col => !columns.includes(col));
      
      if (missingColumns.length > 0) {
        this.errors.push(`CSV missing required columns: ${missingColumns.join(', ')}`);
      }
      
      // Check data quality
      let validRows = 0;
      let migrationRows = 0;
      
      csvData.forEach((row, index) => {
        if (row.tagId && !isNaN(parseInt(row.tagId))) {
          validRows++;
          if (row['migrate_to_ga4'] === 'TRUE') {
            migrationRows++;
            if (!row.event_name || row.event_name.trim() === '') {
              this.warnings.push(`Row ${index + 1}: Missing event_name for migration`);
            }
          }
        }
      });
      
      logger.success(`CSV validation complete: ${validRows} valid rows, ${migrationRows} marked for migration`);
      
    } catch (error) {
      this.errors.push(`CSV validation error: ${error.message}`);
    }
  }

  /**
   * Check GTM container JSON structure
   */
  async checkGTMStructure() {
    logger.info('Checking GTM container structure...');
    
    try {
      const jsonPath = path.join(process.cwd(), 'input.json');
      if (!fs.existsSync(jsonPath)) return;
      
      const gtmData = FileReader.readJSON(jsonPath);
      
      // Check GTM format
      if (!gtmData.containerVersion) {
        this.errors.push('Invalid GTM container format: missing containerVersion');
        return;
      }
      
      const cv = gtmData.containerVersion;
      
      // Check required sections
      const requiredSections = ['tag', 'trigger', 'variable'];
      const missingSections = requiredSections.filter(section => !Array.isArray(cv[section]));
      
      if (missingSections.length > 0) {
        this.errors.push(`GTM container missing sections: ${missingSections.join(', ')}`);
      }
      
      // Check for UA tags
      const uaTags = cv.tag?.filter(tag => tag.type === 'ua') || [];
      const ga4Tags = cv.tag?.filter(tag => tag.type === 'gaawe') || [];
      
      if (uaTags.length === 0) {
        this.warnings.push('No Universal Analytics tags found in container');
      }
      
      logger.success(`GTM container valid: ${uaTags.length} UA tags, ${ga4Tags.length} GA4 tags`);
      
    } catch (error) {
      this.errors.push(`GTM container validation error: ${error.message}`);
    }
  }

  /**
   * Display validation results
   */
  displayResults() {
    console.log('\n' + '=' .repeat(50));
    console.log('📋 VALIDATION RESULTS');
    console.log('=' .repeat(50));
    
    if (this.errors.length === 0 && this.warnings.length === 0) {
      console.log('✅ All checks passed! Ready to run migration.');
    } else {
      if (this.errors.length > 0) {
        console.log('\n❌ ERRORS (must fix before migration):');
        this.errors.forEach((error, index) => {
          console.log(`   ${index + 1}. ${error}`);
        });
      }
      
      if (this.warnings.length > 0) {
        console.log('\n⚠️  WARNINGS (should review):');
        this.warnings.forEach((warning, index) => {
          console.log(`   ${index + 1}. ${warning}`);
        });
      }
      
      if (this.errors.length > 0) {
        console.log('\n🔧 Please fix the errors above before running the migration.');
        process.exit(1);
      } else {
        console.log('\n✅ No blocking errors found. Migration can proceed.');
      }
    }
    
    console.log('=' .repeat(50));
  }
}

/**
 * Main function
 */
async function main() {
  const validator = new InputValidator();
  await validator.validate();
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('Validation failed:', error.message);
    process.exit(1);
  });
}

module.exports = InputValidator;
