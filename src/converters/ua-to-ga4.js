const logger = require('../utils/logger');

/**
 * UA to GA4 converter class
 * Handles the conversion of Universal Analytics tags to Google Analytics 4 tags
 */
class UAToGA4Converter {
  constructor(config) {
    this.config = config;
  }

  /**
   * Convert UA tags to GA4 tags based on CSV configuration
   * @param {Array} csvData - Configuration data from CSV
   * @param {Object} gtmData - GTM container data
   * @returns {Object} Converted GTM container
   */
  convert(csvData, gtmData) {
    try {
      logger.info('Starting UA to GA4 conversion');

      const containerVersion = gtmData.containerVersion;
      const tagsToMigrate = this.filterTagsToMigrate(csvData, containerVersion.tag);
      
      logger.stats('Migration Summary', {
        'Total tags in container': containerVersion.tag.length,
        'Tags marked for migration': tagsToMigrate.length,
        'UA tags found': containerVersion.tag.filter(tag => tag.type === 'ua').length
      });

      const convertedTags = this.convertTags(tagsToMigrate, csvData, containerVersion.tag);
      const outputContainer = this.buildOutputContainer(
        convertedTags,
        containerVersion,
        tagsToMigrate
      );

      logger.success(`Converted ${convertedTags.length} tags successfully`);
      return outputContainer;

    } catch (error) {
      logger.error('Conversion failed:', error.message);
      throw error;
    }
  }

  /**
   * Filter tags that should be migrated based on CSV configuration
   * @param {Array} csvData - CSV configuration data
   * @param {Array} allTags - All tags from GTM container
   * @returns {Array} Tags to be migrated
   */
  filterTagsToMigrate(csvData, allTags) {
    const migrationMap = this.buildMigrationMap(csvData);
    
    const tagsToMigrate = allTags.filter(tag => {
      const csvEntry = migrationMap.get(tag.tagId);
      return csvEntry && 
             csvEntry.shouldMigrate && 
             tag.type === 'ua' && 
             !tag.paused;
    });

    // Log any non-UA tags marked for migration
    const nonUATags = allTags.filter(tag => {
      const csvEntry = migrationMap.get(tag.tagId);
      return csvEntry && csvEntry.shouldMigrate && tag.type !== 'ua';
    });

    if (nonUATags.length > 0) {
      logger.warn(`Found ${nonUATags.length} non-UA tags marked for migration:`);
      nonUATags.forEach(tag => {
        logger.debug(`Tag ID: ${tag.tagId}, Name: ${tag.name}, Type: ${tag.type}`);
      });
    }

    return tagsToMigrate;
  }

  /**
   * Build a map of tag IDs to their migration configuration
   * @param {Array} csvData - CSV configuration data
   * @returns {Map} Migration configuration map
   */
  buildMigrationMap(csvData) {
    const migrationMap = new Map();
    
    csvData.forEach(row => {
      const tagId = row.tagId?.toString(); // Keep as string to match GTM format
      const shouldMigrate = row['migrate_to_ga4'] === 'TRUE';
      const eventName = row.event_name;
      
      if (tagId) {
        migrationMap.set(tagId, {
          shouldMigrate,
          eventName,
          ...row
        });
      }
    });

    return migrationMap;
  }

  /**
   * Convert UA tags to GA4 format
   * @param {Array} tagsToMigrate - UA tags to convert
   * @param {Array} csvData - CSV configuration data
   * @param {Array} allTags - All tags in container for finding highest ID
   * @returns {Array} Converted GA4 tags
   */
  convertTags(tagsToMigrate, csvData, allTags) {
    const migrationMap = this.buildMigrationMap(csvData);
    const convertedTags = [];
    
    // Find the actual highest tag ID (more efficient than × 3)
    const highestTagId = Math.max(...allTags.map(tag => parseInt(tag.tagId) || 0));
    
    // Start from lowest multiple of 100 greater than highest tag ID
    const safeStartId = Math.ceil((highestTagId + 1) / 100) * 100;
    
    logger.info(`Highest existing tag ID: ${highestTagId}`);
    logger.info(`New GA4 tags will start at ID: ${safeStartId}`);

    tagsToMigrate.forEach((uaTag, index) => {
      try {
        const csvEntry = migrationMap.get(uaTag.tagId);
        const ga4Tag = this.convertSingleTag(uaTag, csvEntry, index, safeStartId);
        convertedTags.push(ga4Tag);
      } catch (error) {
        logger.warn(`Failed to convert tag ${uaTag.tagId} (${uaTag.name}):`, error.message);
      }
    });

    return convertedTags;
  }

  /**
   * Convert a single UA tag to GA4
   * @param {Object} uaTag - UA tag to convert
   * @param {Object} csvEntry - CSV configuration for this tag
   * @param {number} index - Index for generating new tag ID
   * @param {number} safeStartId - Safe starting ID based on highest existing tag ID
   * @returns {Object} GA4 tag
   */
  convertSingleTag(uaTag, csvEntry, index, safeStartId) {
    if (!csvEntry?.eventName) {
      throw new Error('Missing event name in CSV configuration');
    }

    const ga4Tag = this.createTagSkeleton(uaTag);
    
    // Set basic GA4 properties
    ga4Tag.name = `GA4_${uaTag.name}`;
    ga4Tag.type = 'gaawe';
    // Use actual highest tag ID + buffer (convert to string for consistency)
    ga4Tag.tagId = (index + safeStartId).toString();
    ga4Tag.accountId = this.config.accountId;
    ga4Tag.containerId = this.config.containerId;

    // Set GA4 parameters
    ga4Tag.parameter = [
      {
        type: 'TEMPLATE',
        key: 'eventName',
        value: csvEntry.eventName
      },
      {
        type: 'TEMPLATE',
        key: 'measurementIdOverride',
        value: this.config.ga4MeasurementId
      }
    ];

    // Add event settings if needed
    const eventSettings = this.extractEventSettings(uaTag);
    if (eventSettings.length > 0) {
      ga4Tag.parameter.push({
        type: 'LIST',
        key: 'eventSettingsTable',
        list: eventSettings
      });
    }

    return ga4Tag;
  }

  /**
   * Create a skeleton tag by copying relevant properties from UA tag
   * @param {Object} uaTag - Source UA tag
   * @returns {Object} Tag skeleton
   */
  createTagSkeleton(uaTag) {
    const {
      accountId,
      containerId,
      name,
      path,
      parameter,
      fingerprint,
      type,
      tagManagerUrl,
      workspaceId,
      tagId,
      ...skeleton
    } = uaTag;

    return skeleton;
  }

  /**
   * Extract event settings from UA tag parameters
   * @param {Object} uaTag - UA tag
   * @returns {Array} Event settings for GA4
   */
  extractEventSettings(uaTag) {
    const settings = [];

    if (!uaTag.parameter) return settings;

    // Extract custom dimensions and metrics
    const customDefinitions = this.extractCustomDefinitions(uaTag);
    const fieldsToSet = this.extractFieldsToSet(uaTag);
    const eventData = this.extractUAEventData(uaTag);

    return [...customDefinitions, ...fieldsToSet, ...eventData];
  }

  /**
   * Extract custom dimensions and metrics
   * @param {Object} uaTag - UA tag
   * @returns {Array} Custom definitions
   */
  extractCustomDefinitions(uaTag) {
    const definitions = [];

    uaTag.parameter.forEach(param => {
      if (param.key === 'dimension' || param.key === 'metric') {
        param.list?.forEach(entity => {
          let indexNumber = '0';
          let definitionValue = '';

          entity.map.forEach(map => {
            if (map.key === 'index') {
              indexNumber = map.value;
            } else if (map.key === 'dimension' || map.key === 'metric') {
              definitionValue = map.value;
            }
          });

          if (definitionValue) {
            definitions.push(this.buildParameterMapObject(
              `custom_${param.key}_${indexNumber}`,
              definitionValue
            ));
          }
        });
      }
    });

    return definitions;
  }

  /**
   * Extract fields to set from UA tag
   * @param {Object} uaTag - UA tag
   * @returns {Array} Fields to set
   */
  extractFieldsToSet(uaTag) {
    const fields = [];

    uaTag.parameter.forEach(param => {
      if (param.key === 'fieldsToSet') {
        param.list?.forEach(field => {
          let fieldName = '';
          let fieldValue = '';

          field.map.forEach(map => {
            if (map.key === 'fieldName') {
              fieldName = this.convertToSnakeCase(map.value);
            } else if (map.key === 'value') {
              fieldValue = map.value;
            }
          });

          if (fieldName && fieldValue) {
            fields.push(this.buildParameterMapObject(fieldName, fieldValue));
          }
        });
      }
    });

    return fields;
  }

  /**
   * Extract UA event data (category, action, label)
   * @param {Object} uaTag - UA tag
   * @returns {Array} Event data
   */
  extractUAEventData(uaTag) {
    const eventData = [];

    uaTag.parameter.forEach(param => {
      if (['eventCategory', 'eventAction', 'eventLabel'].includes(param.key)) {
        const ga4ParamName = param.key.replace('event', '').toLowerCase();
        eventData.push(this.buildParameterMapObject(ga4ParamName, param.value));
      }
    });

    return eventData;
  }

  /**
   * Convert camelCase to snake_case
   * @param {string} text - Text to convert
   * @returns {string} snake_case text
   */
  convertToSnakeCase(text) {
    if (!text || /{{/.test(text)) return text; // Don't convert GTM variables
    return text.replace(/([A-Z])/g, ' $1').split(' ').join('_').toLowerCase();
  }

  /**
   * Build a parameter map object for GA4
   * @param {string} name - Parameter name
   * @param {string} value - Parameter value
   * @returns {Object} Parameter map object
   */
  buildParameterMapObject(name, value) {
    return {
      map: [
        { value: name, type: 'TEMPLATE', key: 'parameter' },
        { value: value.toString(), type: 'TEMPLATE', key: 'parameterValue' }
      ],
      type: 'MAP'
    };
  }

  /**
   * Build the final output container
   * @param {Array} convertedTags - Converted GA4 tags
   * @param {Object} containerVersion - Original container version
   * @param {Array} tagsToMigrate - Original UA tags that were migrated
   * @returns {Object} Complete GTM container
   */
  buildOutputContainer(convertedTags, containerVersion, tagsToMigrate) {
    // Get all trigger IDs used by migrated tags
    const usedTriggerIds = new Set();
    tagsToMigrate.forEach(tag => {
      [
        ...(tag.firingTriggerId || []),
        ...(tag.blockingTriggerId || [])
      ].forEach(id => usedTriggerIds.add(id));
    });

    // Filter and update triggers, variables, folders with account/container IDs
    const outputTriggers = containerVersion.trigger
      .filter(trigger => trigger) // Remove null/undefined
      .map(trigger => ({
        ...trigger,
        accountId: this.config.accountId,
        containerId: this.config.containerId
      }));

    const outputVariables = containerVersion.variable
      .filter(variable => variable)
      .map(variable => ({
        ...variable,
        accountId: this.config.accountId,
        containerId: this.config.containerId
      }));

    const outputBuiltInVariables = containerVersion.builtInVariable
      .filter(variable => variable)
      .map(variable => ({
        ...variable,
        accountId: this.config.accountId,
        containerId: this.config.containerId
      }));

    const outputFolders = containerVersion.folder
      .filter(folder => folder)
      .map(folder => ({
        ...folder,
        accountId: this.config.accountId,
        containerId: this.config.containerId
      }));

    return {
      exportFormatVersion: 2,
      containerVersion: {
        tag: convertedTags,
        trigger: outputTriggers,
        variable: outputVariables,
        builtInVariable: outputBuiltInVariables,
        folder: outputFolders
      }
    };
  }
}

module.exports = UAToGA4Converter;
