const path = require('path');
const fs = require('fs');

/**
 * Configuration manager for GTM migration tool
 */
class Config {
  constructor() {
    this.loadEnvironmentVariables();
    this.validateRequiredConfig();
  }

  /**
   * Load environment variables from .env file
   */
  loadEnvironmentVariables() {
    try {
      require('dotenv').config();
    } catch (error) {
      console.warn('dotenv not available or .env file not found. Using system environment variables.');
    }

    this.accountId = process.env.ACCOUNT_ID;
    this.containerId = process.env.CONTAINER_ID;
    this.ga4MeasurementId = process.env.GA4_MEASUREMENT_ID;
  }

  /**
   * Validate that all required configuration is present
   */
  validateRequiredConfig() {
    const missing = [];

    if (!this.accountId) missing.push('ACCOUNT_ID');
    if (!this.containerId) missing.push('CONTAINER_ID');
    if (!this.ga4MeasurementId) missing.push('GA4_MEASUREMENT_ID');

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}\n` +
        'Please create a .env file with these variables or set them in your environment.'
      );
    }
  }

  /**
   * Get input file paths
   */
  getInputPaths() {
    return {
      csvFile: path.join(process.cwd(), 'data.csv'),
      inputJson: path.join(process.cwd(), 'input.json'),
      outputJson: path.join(process.cwd(), 'output.json')
    };
  }

  /**
   * Validate that input files exist
   */
  validateInputFiles() {
    const paths = this.getInputPaths();
    const missing = [];

    if (!fs.existsSync(paths.csvFile)) missing.push('data.csv');
    if (!fs.existsSync(paths.inputJson)) missing.push('input.json');

    if (missing.length > 0) {
      throw new Error(
        `Missing required input files: ${missing.join(', ')}\n` +
        'Please ensure these files are in the project root directory.'
      );
    }
  }

  /**
   * Get all configuration values
   */
  getConfig() {
    return {
      accountId: this.accountId,
      containerId: this.containerId,
      ga4MeasurementId: this.ga4MeasurementId,
      ...this.getInputPaths()
    };
  }
}

module.exports = Config;
