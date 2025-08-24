const fs = require('fs');
const Papa = require('papaparse');
const logger = require('./logger');

/**
 * Utility class for reading and parsing input files
 */
class FileReader {
  /**
   * Read and parse CSV file
   * @param {string} filePath - Path to the CSV file
   * @returns {Promise<Array>} Parsed CSV data
   */
  static async readCSV(filePath) {
    try {
      logger.info(`Reading CSV file: ${filePath}`);
      const file = fs.readFileSync(filePath, 'utf8');
      
      return new Promise((resolve, reject) => {
        Papa.parse(file, {
          header: true,
          complete: (results) => {
            if (results.errors.length > 0) {
              logger.warn('CSV parsing warnings:', results.errors);
            }
            
            const validData = results.data.filter(row => {
              // Filter out empty rows
              return Object.values(row).some(value => value && value.trim() !== '');
            });
            
            logger.success(`Parsed CSV with ${validData.length} valid rows`);
            resolve(validData);
          },
          error: (error) => {
            logger.error('Error parsing CSV:', error.message);
            reject(error);
          }
        });
      });
    } catch (error) {
      logger.error(`Failed to read CSV file: ${error.message}`);
      throw error;
    }
  }

  /**
   * Read and parse JSON file
   * @param {string} filePath - Path to the JSON file
   * @returns {Object} Parsed JSON data
   */
  static readJSON(filePath) {
    try {
      logger.info(`Reading JSON file: ${filePath}`);
      const content = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(content);
      
      // Validate GTM container structure
      if (!data.containerVersion) {
        throw new Error('Invalid GTM container format: missing containerVersion');
      }
      
      const stats = {
        tags: data.containerVersion.tag?.length || 0,
        triggers: data.containerVersion.trigger?.length || 0,
        variables: data.containerVersion.variable?.length || 0,
        folders: data.containerVersion.folder?.length || 0
      };
      
      logger.stats('GTM Container Contents', stats);
      return data;
    } catch (error) {
      logger.error(`Failed to read JSON file: ${error.message}`);
      throw error;
    }
  }

  /**
   * Write JSON file with formatted output
   * @param {string} filePath - Path to write the file
   * @param {Object} data - Data to write
   */
  static writeJSON(filePath, data) {
    try {
      logger.info(`Writing JSON file: ${filePath}`);
      const formattedContent = JSON.stringify(data, null, 2);
      fs.writeFileSync(filePath, formattedContent, 'utf8');
      logger.success(`Successfully wrote ${filePath}`);
    } catch (error) {
      logger.error(`Failed to write JSON file: ${error.message}`);
      throw error;
    }
  }
}

module.exports = FileReader;
