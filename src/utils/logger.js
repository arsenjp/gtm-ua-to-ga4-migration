/**
 * Simple logging utility for GTM migration tool
 */
class Logger {
  constructor(level = 'info') {
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    this.currentLevel = this.levels[level] || this.levels.info;
  }

  /**
   * Log error messages
   */
  error(message, data = null) {
    if (this.currentLevel >= this.levels.error) {
      console.error(`❌ ERROR: ${message}`);
      if (data) console.error(data);
    }
  }

  /**
   * Log warning messages
   */
  warn(message, data = null) {
    if (this.currentLevel >= this.levels.warn) {
      console.warn(`⚠️  WARN: ${message}`);
      if (data) console.warn(data);
    }
  }

  /**
   * Log info messages
   */
  info(message, data = null) {
    if (this.currentLevel >= this.levels.info) {
      console.log(`ℹ️  INFO: ${message}`);
      if (data) console.log(data);
    }
  }

  /**
   * Log debug messages
   */
  debug(message, data = null) {
    if (this.currentLevel >= this.levels.debug) {
      console.log(`🐛 DEBUG: ${message}`);
      if (data) console.log(data);
    }
  }

  /**
   * Log success messages
   */
  success(message, data = null) {
    if (this.currentLevel >= this.levels.info) {
      console.log(`✅ SUCCESS: ${message}`);
      if (data) console.log(data);
    }
  }

  /**
   * Log statistics
   */
  stats(title, stats) {
    if (this.currentLevel >= this.levels.info) {
      console.log(`📊 ${title}:`);
      Object.entries(stats).forEach(([key, value]) => {
        console.log(`   ${key}: ${value}`);
      });
    }
  }
}

module.exports = new Logger(process.env.LOG_LEVEL || 'info');
